import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

import { useNotifications } from '@/components/ui/notifications';
import { useGardeNavigation } from '@/hooks/use-garde-navigation';
import {
  type BlocsBrouillon,
  brouillonsActifs,
  ecrireBrouillon,
  effacerBrouillon,
  lireBrouillon,
} from '@/lib/brouillons-examen';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

import type { BlocsServeur } from '../utils/blocs-examen';
import { estExamenModifie } from '../utils/examen-modifie';
import { setSectionValues } from '../utils/form-hydration';
import {
  champsModifies,
  fusionnerBloc,
  memeValeur,
  type Valeurs,
} from '../utils/fusion-saisie';

export interface ConflitChamp {
  bloc: string;
  champ: string;
  mien: unknown;
  serveur: unknown;
}

export type ChoixConflit = 'mien' | 'serveur';

type ExamenVersionne = { version?: string; is_completed: boolean };

export type ResultatEnregistrement<TExamen> =
  | { statut: 'enregistre'; examen: TExamen }
  | { statut: 'rien' }
  | { statut: 'echec' };

interface Enregistrement<TExamen> {
  /** Blocs que cet enregistrement peut écrire. */
  blocs: readonly string[];
  /** Blocs envoyés même sans modification. */
  toujours?: readonly string[];
  /**
   * Blocs préremplis, envoyés sans modification s'ils n'ont jamais été
   * enregistrés ET si l'utilisateur les a eus à l'écran : cliquer sur
   * « Sauvegarder » devant « Normal » vaut constat, sinon rien n'est affirmé.
   */
  siVus?: readonly string[];
  /** Envoyer même si aucun bloc n'a changé (autre donnée à écrire). */
  forcer?: boolean;
  /** Blocs effacés par cette écriture : la saisie affichée reste, sans être envoyée. */
  efface?: readonly string[];
  valider?: () => Promise<boolean>;
  envoyer: (
    aEnvoyer: ReadonlySet<string>,
    version: string | undefined,
  ) => Promise<TExamen>;
}

interface OptionsSaisie<TForm extends FieldValues, TExamen> {
  form: UseFormReturn<TForm>;
  type: 'adulte' | 'enfant';
  examenId: number;
  utilisateurId: string | undefined;
  /** Doit être stable (constante de module). */
  blocs: readonly string[];
  /** Doit être stable (fonction de module). */
  lireBlocs: (examen: TExamen) => BlocsServeur;
  examen: TExamen | undefined;
  relire: () => Promise<{ data?: TExamen; isError: boolean }>;
  /** Appelé à chaque examen reçu, avant la fusion. */
  surExamen?: (examen: TExamen) => void;
  /** Un bloc masqué à l'écran ne compte pas comme une saisie en cours. */
  blocVisible?: (bloc: string) => boolean;
  /** Autre réglage de l'écran non enregistré (hors formulaire). */
  autreModification?: () => boolean;
}

const copier = <T>(valeur: T): T => structuredClone(valeur);

/**
 * Saisie d'un examen partagé : fusion au rechargement, envoi des seuls blocs
 * modifiés sous contrôle de version, conflits, brouillon et garde de sortie.
 * Commun aux pages adulte et enfant.
 */
export function useSaisieExamen<
  TForm extends FieldValues,
  TExamen extends ExamenVersionne,
>(options: OptionsSaisie<TForm, TExamen>) {
  const { form, type, examenId, utilisateurId, blocs, examen } = options;
  const { addNotification } = useNotifications();
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  // Dernières valeurs connues du serveur ; à défaut, celles du formulaire vierge.
  const viergeRef = useRef<Record<string, Valeurs> | null>(null);
  const baseRef = useRef<Record<string, Valeurs>>({});
  const presentsRef = useRef<ReadonlySet<string>>(new Set());
  const vusRef = useRef<Set<string>>(new Set());
  const examenRef = useRef<TExamen | undefined>(undefined);
  const fileRef = useRef<Promise<unknown>>(Promise.resolve());
  const enVolRef = useRef(0);
  const enAttenteRef = useRef<TExamen | undefined>(undefined);
  // Un examen déjà reçu ne se réapplique pas : le rendu qui l'apporte peut
  // arriver APRÈS un enregistrement plus récent et remettrait l'ancienne valeur.
  const dejaRecusRef = useRef(new WeakSet<object>());
  const hydratationRef = useRef(false);

  const [conflits, setConflits] = useState<ConflitChamp[]>([]);

  // La clé porte l'examen : passer à un autre examen repart de zéro.
  const marquerVu = useCallback(
    (bloc: string) => {
      vusRef.current.add(`${examenId}:${bloc}`);
    },
    [examenId],
  );

  const valeursDe = useCallback(
    (bloc: string): Valeurs =>
      (form.getValues as (nom: string) => Valeurs | undefined)(bloc) ?? {},
    [form],
  );

  const poser = useCallback(
    (bloc: string, champ: string, valeur: unknown) => {
      hydratationRef.current = true;
      setSectionValues(form as never, `${bloc}.${champ}`, valeur);
      hydratationRef.current = false;
    },
    [form],
  );

  // =====================================================================
  // Modifications en cours
  // =====================================================================

  const blocsModifies = useCallback((): string[] => {
    if (!examenRef.current) return [];
    const { blocVisible } = optionsRef.current;
    return blocs.filter(
      (bloc) =>
        (blocVisible?.(bloc) ?? true) &&
        champsModifies(baseRef.current[bloc] ?? {}, valeursDe(bloc)).length > 0,
    );
  }, [blocs, valeursDe]);

  /** Un examen finalisé est en lecture seule : rien à perdre ni à garder. */
  const estModifie = useCallback((): boolean => {
    if (!examenRef.current || examenRef.current.is_completed) return false;
    return (
      blocsModifies().length > 0 ||
      (optionsRef.current.autreModification?.() ?? false)
    );
  }, [blocsModifies]);

  useGardeNavigation(estModifie);

  // =====================================================================
  // Brouillon
  // =====================================================================

  const identite = useMemo(
    () => (utilisateurId ? { type, examenId, utilisateurId } : null),
    [type, examenId, utilisateurId],
  );
  const brouillonLuRef = useRef(false);
  // Brouillon retrouvé, tant que l'utilisateur n'a pas répondu.
  const proposeRef = useRef<BlocsBrouillon | null>(null);
  const [brouillonPropose, setBrouillonPropose] = useState<Date | null>(null);

  const garderBrouillon = useCallback(() => {
    if (!identite || !brouillonLuRef.current) return;
    if (!examenRef.current || examenRef.current.is_completed) return;
    if (useGardeNavigationStore.getState().sortieConfirmee) return;

    const enCours = Object.fromEntries(
      blocsModifies().map((bloc) => {
        const base = baseRef.current[bloc] ?? {};
        const courant = valeursDe(bloc);
        const champs = champsModifies(base, courant).map((champ) => [
          champ,
          { valeur: courant[champ] ?? null, base: base[champ] ?? null },
        ]);
        return [bloc, Object.fromEntries(champs)];
      }),
    ) as BlocsBrouillon;
    const contenu = { ...proposeRef.current };
    for (const [bloc, champs] of Object.entries(enCours)) {
      contenu[bloc] = { ...contenu[bloc], ...champs };
    }
    if (Object.keys(contenu).length > 0) ecrireBrouillon(identite, contenu);
    else effacerBrouillon(identite);
  }, [identite, blocsModifies, valeursDe]);

  useEffect(() => {
    const abonnement = form.watch(() => {
      if (hydratationRef.current) return;
      // On tape encore ici : la sortie acceptée n'a pas abouti (réseau coupé).
      if (useGardeNavigationStore.getState().sortieConfirmee) {
        useGardeNavigationStore.setState({ sortieConfirmee: false });
      }
      garderBrouillon();
    });
    return () => abonnement.unsubscribe();
  }, [form, garderBrouillon]);

  useEffect(() => {
    useGardeNavigationStore.setState({
      brouillonEnAttente: brouillonPropose !== null,
    });
    return () =>
      useGardeNavigationStore.setState({ brouillonEnAttente: false });
  }, [brouillonPropose]);

  /** Retire les champs donnés du brouillon proposé ; `null` = tout. */
  const retirerPropose = useCallback(
    (aRetirer: ((bloc: string, champ: string) => boolean) | null) => {
      if (!proposeRef.current) return;
      const reste = Object.entries(proposeRef.current)
        .map(([bloc, champs]) => [
          bloc,
          Object.fromEntries(
            Object.entries(champs).filter(
              ([champ]) => aRetirer !== null && !aRetirer(bloc, champ),
            ),
          ),
        ])
        .filter(([, champs]) => Object.keys(champs).length > 0);
      proposeRef.current = reste.length > 0 ? Object.fromEntries(reste) : null;
      if (!proposeRef.current) setBrouillonPropose(null);
    },
    [],
  );

  const ajouterConflits = useCallback(
    (nouveaux: ConflitChamp[]) => {
      setConflits((precedents) => {
        const memes = (a: ConflitChamp, b: ConflitChamp) =>
          a.bloc === b.bloc && a.champ === b.champ;
        // Un conflit déjà ouvert prend la dernière valeur du serveur, et
        // disparaît si elle rejoint la saisie.
        const ouverts = precedents
          .filter((c) => !nouveaux.some((n) => memes(n, c)))
          .map((c) => ({
            ...c,
            mien: valeursDe(c.bloc)[c.champ] ?? null,
            serveur: baseRef.current[c.bloc]?.[c.champ] ?? null,
          }))
          .filter((c) => !memeValeur(c.mien, c.serveur));
        const suite = [...ouverts, ...nouveaux];
        return suite.length === 0 && precedents.length === 0
          ? precedents
          : suite;
      });
    },
    [valeursDe],
  );

  // =====================================================================
  // Réception des données du serveur
  // =====================================================================

  const appliquer = useCallback(
    (
      recu: TExamen,
      {
        envoyes = {},
        effaces = [],
      }: {
        envoyes?: Record<string, Valeurs>;
        effaces?: readonly string[];
      } = {},
    ) => {
      viergeRef.current ??= Object.fromEntries(
        blocs.map((bloc) => [bloc, copier(valeursDe(bloc))]),
      );
      const vierge = viergeRef.current;
      optionsRef.current.surExamen?.(recu);
      const recus = optionsRef.current.lireBlocs(recu);
      const nouveaux: ConflitChamp[] = [];
      const base = { ...baseRef.current };
      const presents = new Set<string>();

      for (const bloc of blocs) {
        const envoye = envoyes[bloc];
        const serveur = recus[bloc];
        if (serveur) presents.add(bloc);
        const avant = envoye ?? base[bloc] ?? vierge[bloc];

        if (effaces.includes(bloc)) {
          base[bloc] = vierge[bloc];
          continue;
        }
        if (!serveur && !presentsRef.current.has(bloc)) {
          base[bloc] = avant;
          continue;
        }

        const apres = serveur ?? vierge[bloc];
        const courant = valeursDe(bloc);
        const { aMettreAJour, enConflit } = fusionnerBloc(
          avant,
          courant,
          apres,
        );
        Object.entries(aMettreAJour).forEach(([champ, valeur]) =>
          poser(bloc, champ, copier(valeur)),
        );
        // Réponse à notre propre envoi : ce qui diffère a été tapé pendant
        // l'envoi, ce n'est pas la saisie de quelqu'un d'autre.
        if (!envoye) {
          nouveaux.push(
            ...enConflit.map((champ) => ({
              bloc,
              champ,
              mien: copier(courant[champ] ?? null),
              serveur: apres[champ] ?? null,
            })),
          );
        }
        base[bloc] = copier(apres);
      }

      baseRef.current = base;
      presentsRef.current = presents;
      examenRef.current = recu;
      ajouterConflits(nouveaux);
      garderBrouillon();
      return nouveaux;
    },
    [blocs, valeursDe, poser, ajouterConflits, garderBrouillon],
  );

  useEffect(() => {
    if (!examen || dejaRecusRef.current.has(examen)) return;
    dejaRecusRef.current.add(examen);
    // Pendant un envoi, une relecture peut dater d'avant l'écriture.
    if (enVolRef.current > 0) enAttenteRef.current = examen;
    else appliquer(examen);
  }, [examen, appliquer]);

  // Après la première hydratation seulement : on compare le brouillon au serveur.
  useEffect(() => {
    if (!examen || !identite || brouillonLuRef.current) return;
    if (examen.is_completed) return;
    brouillonLuRef.current = true;
    const brouillon = lireBrouillon(identite);
    const utiles = Object.entries(brouillon?.blocs ?? {})
      .filter(([bloc]) => blocs.includes(bloc))
      .map(([bloc, champs]) => [
        bloc,
        Object.fromEntries(
          Object.entries(champs).filter(
            ([champ, { valeur }]) =>
              !memeValeur(valeur, baseRef.current[bloc]?.[champ]),
          ),
        ),
      ])
      .filter(([, champs]) => Object.keys(champs).length > 0);
    if (brouillon && utiles.length > 0) {
      proposeRef.current = Object.fromEntries(utiles);
      setBrouillonPropose(new Date(brouillon.enregistreLe));
    }
    garderBrouillon();
  }, [examen, identite, blocs, garderBrouillon]);

  const reprendreBrouillon = useCallback(() => {
    const propose = proposeRef.current ?? {};
    const nouveaux: ConflitChamp[] = [];
    for (const [bloc, champs] of Object.entries(propose)) {
      const base = baseRef.current[bloc] ?? {};
      // Ce qui a été retapé depuis l'ouverture est plus récent que le brouillon.
      const retapes = champsModifies(base, valeursDe(bloc));
      for (const [champ, garde] of Object.entries(champs)) {
        if (retapes.includes(champ) || memeValeur(garde.valeur, base[champ])) {
          continue;
        }
        poser(bloc, champ, garde.valeur ?? null);
        if (!memeValeur(garde.base, base[champ])) {
          nouveaux.push({
            bloc,
            champ,
            mien: garde.valeur ?? null,
            serveur: base[champ] ?? null,
          });
        }
      }
    }
    retirerPropose(null);
    ajouterConflits(nouveaux);
    garderBrouillon();
    return Object.keys(propose);
  }, [valeursDe, poser, retirerPropose, ajouterConflits, garderBrouillon]);

  const supprimerBrouillon = useCallback(() => {
    retirerPropose(null);
    garderBrouillon();
  }, [retirerPropose, garderBrouillon]);

  /** Remet le formulaire à l'état du serveur et efface le brouillon. */
  const abandonner = useCallback(() => {
    for (const bloc of blocs) {
      const base = baseRef.current[bloc] ?? {};
      champsModifies(base, valeursDe(bloc)).forEach((champ) =>
        poser(bloc, champ, copier(base[champ] ?? null)),
      );
    }
    setConflits([]);
    retirerPropose(null);
    if (identite) effacerBrouillon(identite);
  }, [blocs, valeursDe, poser, retirerPropose, identite]);

  const resoudre = useCallback(
    (choix: Record<string, ChoixConflit>) => {
      conflits
        .filter(({ bloc }) => choix[bloc] === 'serveur')
        .forEach(({ bloc, champ, serveur }) => poser(bloc, champ, serveur));
      setConflits((ouverts) => ouverts.filter(({ bloc }) => !choix[bloc]));
      garderBrouillon();
    },
    [conflits, poser, garderBrouillon],
  );

  // =====================================================================
  // Envoi
  // =====================================================================

  /** Après un refus pour version périmée. Rend vrai si l'envoi peut être refait. */
  const reprendreApresRefus = useCallback(
    async (surveilles: string[]): Promise<boolean> => {
      const { data: frais, isError } = await optionsRef.current.relire();
      if (!frais || isError) {
        addNotification({
          type: 'error',
          title: 'Examen modifié ailleurs',
          message:
            "Rien n'a été enregistré et la dernière version n'a pas pu être chargée. Votre saisie est conservée : réessayez.",
        });
        return false;
      }
      const recus = optionsRef.current.lireBlocs(frais);
      const touches = surveilles.some(
        (bloc) =>
          champsModifies(
            baseRef.current[bloc] ?? {},
            recus[bloc] ?? viergeRef.current?.[bloc] ?? {},
          ).length > 0,
      );
      enAttenteRef.current = undefined;
      dejaRecusRef.current.add(frais);
      const nouveaux = appliquer(frais);

      if (frais.is_completed) {
        addNotification({
          type: 'warning',
          title: 'Examen finalisé ailleurs',
          message:
            "Rien n'a été enregistré : un autre utilisateur a finalisé cet examen. Rouvrez-le pour le modifier.",
        });
        return false;
      }
      if (!touches) {
        addNotification({
          type: 'info',
          title: 'Examen modifié ailleurs',
          message:
            "Un autre utilisateur a modifié d'autres parties de cet examen : elles ont été mises à jour à l'écran.",
        });
        return true;
      }
      addNotification({
        type: 'warning',
        title: 'Examen modifié ailleurs',
        message:
          nouveaux.length > 0
            ? "Rien n'a été enregistré. Votre saisie est conservée : choisissez les valeurs à garder, puis enregistrez."
            : "Rien n'a été enregistré. Votre saisie est conservée et le reste a été mis à jour : vérifiez, puis enregistrez de nouveau.",
      });
      return false;
    },
    [addNotification, appliquer],
  );

  const tenter = useCallback(
    async (
      demande: Enregistrement<TExamen>,
      dernierEssai: boolean,
    ): Promise<ResultatEnregistrement<TExamen>> => {
      if (demande.valider && !(await demande.valider())) {
        return { statut: 'echec' };
      }
      const version = examenRef.current?.version;
      const aEnvoyer = demande.blocs.filter(
        (bloc) =>
          version === undefined ||
          demande.toujours?.includes(bloc) ||
          (!presentsRef.current.has(bloc) &&
            vusRef.current.has(`${examenId}:${bloc}`) &&
            demande.siVus?.includes(bloc)) ||
          champsModifies(baseRef.current[bloc] ?? {}, valeursDe(bloc)).length >
            0,
      );
      if (aEnvoyer.length === 0 && !demande.forcer) return { statut: 'rien' };

      const envoyes = Object.fromEntries(
        aEnvoyer.map((bloc) => [bloc, copier(valeursDe(bloc))]),
      );
      const retapes = Object.fromEntries(
        aEnvoyer.map((bloc) => [
          bloc,
          champsModifies(baseRef.current[bloc] ?? {}, envoyes[bloc]),
        ]),
      );
      try {
        const recu = await demande.envoyer(new Set(aEnvoyer), version);
        enAttenteRef.current = undefined;
        // Seul ce qui a été RETAPÉ remplace le brouillon. Un bloc part aussi
        // sans modification : son brouillon non repris reste alors proposé.
        retirerPropose(
          (bloc, champ) =>
            (demande.efface?.includes(bloc) ?? false) ||
            (retapes[bloc]?.includes(champ) ?? false),
        );
        appliquer(recu, { envoyes, effaces: demande.efface });
        return { statut: 'enregistre', examen: recu };
      } catch (erreur) {
        // Les autres erreurs sont déjà affichées par la mutation.
        if (!estExamenModifie(erreur)) return { statut: 'echec' };
        const surveilles = [...aEnvoyer, ...(demande.efface ?? [])];
        const peutReessayer = await reprendreApresRefus(surveilles);
        if (!peutReessayer) return { statut: 'echec' };
        if (!dernierEssai) return tenter(demande, true);
        addNotification({
          type: 'warning',
          title: 'Rien n’a été enregistré',
          message:
            "L'examen est en cours de modification ailleurs. Votre saisie est conservée : réessayez dans un instant.",
        });
        return { statut: 'echec' };
      }
    },
    [
      addNotification,
      appliquer,
      examenId,
      reprendreApresRefus,
      retirerPropose,
      valeursDe,
    ],
  );

  /**
   * Enregistre à la suite des envois déjà demandés : chacun part avec la
   * version rendue par le précédent, deux envois du même écran ne se bloquent pas.
   */
  const enregistrer = useCallback(
    (
      demande: Enregistrement<TExamen>,
    ): Promise<ResultatEnregistrement<TExamen>> => {
      enVolRef.current += 1;
      const envoi = fileRef.current
        .then(() => tenter(demande, false))
        .finally(() => {
          enVolRef.current -= 1;
          const enAttente = enAttenteRef.current;
          if (enVolRef.current === 0 && enAttente) {
            enAttenteRef.current = undefined;
            appliquer(enAttente);
          }
        });
      fileRef.current = envoi.catch(() => undefined);
      return envoi;
    },
    [tenter, appliquer],
  );

  return {
    abandonner,
    brouillonPropose,
    brouillonsActifs: brouillonsActifs(),
    conflits,
    enregistrer,
    estModifie,
    marquerVu,
    reprendreBrouillon,
    resoudre,
    supprimerBrouillon,
  };
}

export type SaisieExamen = Pick<
  ReturnType<typeof useSaisieExamen>,
  | 'brouillonPropose'
  | 'conflits'
  | 'marquerVu'
  | 'reprendreBrouillon'
  | 'resoudre'
  | 'supprimerBrouillon'
>;
