import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import { baseDe } from './base-saisie';
import { LIBELLES_BLOCS } from './blocs-examen';
import { memeValeur, type Valeurs } from './fusion-saisie';

export interface ErreurSaisie {
  /** Chemin du champ dans le formulaire : `refraction.od_axis`. */
  chemin: string;
  message: string;
}

/**
 * Champs jugés ENSEMBLE par une règle. Un groupe resté tel que le serveur l'a
 * rendu n'est pas jugé : comme l'API, on ne bloque pas un dossier ancien sur
 * une valeur que la personne n'a pas touchée.
 */
const GROUPES: Record<string, RegExp[]> = {
  visualAcuity: [
    /^(porte_lunettes|avac_(od|og|odg)(_stade)?)$/,
    /^avsc_od/,
    /^avsc_og/,
  ],
  refraction: [
    /^od_(sphere|cylinder|axis)$/,
    /^og_(sphere|cylinder|axis)$/,
    /^correction$|_avec_correction$/,
  ],
  visionBinoculaire: [
    /^hirschberg/,
    /^pupillary_reflex/,
    /^cover_test_vl/,
    /^cover_test_vp/,
  ],
  clinicalCheck: [/^reflet/, /^(fond_oeil|fo_detail)$/],
  plaintes: [
    /^(eye_symptom|autre)$/,
    /^diplopie/,
    /^strabisme/,
    /^nystagmus/,
    /^ptosis/,
  ],
  bp_sg_anterieur: [
    /^cornee/,
    /^iris/,
    /^(transparence|type_anomalie|quantite_anomalie)/,
  ],
  bp_sg_posterieur: [/^vitre/, /^(papille|cd$)/, /^retine/],
};

/** L'API rejuge ces acuités dès que le bloc part, même inchangées. */
const ACUITE_PRESCRITE = /^avac_(od|og|odg)_prescrite$/;

/** Ces acuités sont dans le bloc de l'acuité, mais à l'écran Réfraction. */
export const estAcuitePrescrite = ({ chemin }: ErreurSaisie): boolean =>
  ACUITE_PRESCRITE.test(chemin.replace(/^visualAcuity\./, ''));

/** L'écran où corriger : l'erreur peut être sur un onglet qui n'est pas ouvert. */
function lieu(erreur: ErreurSaisie): string {
  const bloc = estAcuitePrescrite(erreur)
    ? 'refraction'
    : Object.keys(LIBELLES_BLOCS).find((b) =>
        erreur.chemin.startsWith(`${b}.`),
      );
  return bloc ? `${LIBELLES_BLOCS[bloc]} : ` : '';
}

function champsJugesAvec(
  bloc: string,
  champ: string,
  cles: string[],
): string[] {
  if (bloc === 'visualAcuity' && ACUITE_PRESCRITE.test(champ)) return cles;
  const groupe = GROUPES[bloc.split('.').pop() ?? bloc]?.find((motif) =>
    motif.test(champ),
  );
  return groupe ? cles.filter((cle) => groupe.test(cle)) : [champ];
}

/** Erreurs des champs donnés, sans celles que porte déjà un dossier ancien. */
export async function erreursDeSaisie<T extends FieldValues>(
  form: UseFormReturn<T>,
  champs: readonly string[],
): Promise<ErreurSaisie[]> {
  const base = baseDe(form.control);
  const erreurs = aplatir(await erreursDuResolveur(form, [...champs])).filter(
    ({ chemin }) =>
      champs.some((c) => chemin === c || chemin.startsWith(`${c}.`)),
  );
  return erreurs.filter(({ chemin }) => {
    const bloc = Object.keys(base).find((b) => chemin.startsWith(`${b}.`));
    if (!bloc) return true;
    const champ = chemin.slice(bloc.length + 1).split('.')[0];
    const courant = (form.getValues as (nom: string) => Valeurs | undefined)(
      bloc,
    );
    const cles = Object.keys({ ...base[bloc], ...courant });
    return champsJugesAvec(bloc, champ, cles).some(
      (cle) => !memeValeur(base[bloc]?.[cle], courant?.[cle]),
    );
  });
}

/**
 * Valide les champs d'une section AVANT de l'enregistrer.
 *
 * POURQUOI — les écrans d'examen lisent leurs valeurs avec `getValues()` et
 * appellent l'API directement. `zodResolver` ne s'exécutant qu'à la soumission,
 * qui n'a jamais lieu ici, AUCUNE règle du formulaire ne s'appliquait : un
 * cylindre hors bornes ou un nystagmus sans œil affecté partaient au serveur,
 * qui les refusait (Sentry GUISSAPI-17, GUISSAPI-N, prod 17/09/2026).
 *
 * La validation reste LIMITÉE à la section enregistrée : un examen se remplit
 * en plusieurs fois, et une plainte incomplète ne doit pas empêcher de
 * sauvegarder la réfraction.
 */
export async function validerSection<T extends FieldValues>(
  form: UseFormReturn<T>,
  champs: Path<T>[],
  signaler: (message: string) => void,
): Promise<boolean> {
  const erreurs = await afficherErreurs(form, champs);
  if (erreurs.length === 0) return true;
  signaler(`${lieu(erreurs[0])}${erreurs[0].message}`);
  return false;
}

/** Montre sous chaque champ son erreur, et retire celles qui ne valent plus. */
export async function afficherErreurs<T extends FieldValues>(
  form: UseFormReturn<T>,
  champs: readonly string[],
): Promise<ErreurSaisie[]> {
  const erreurs = await erreursDeSaisie(form, champs);
  form.clearErrors(champs as Path<T>[]);
  erreurs.forEach(({ chemin, message }) =>
    form.setError(chemin as Path<T>, { type: 'saisie', message }),
  );
  return erreurs;
}

const MESSAGE_PAR_DEFAUT =
  'Certains champs ne respectent pas les règles de saisie.';

function aplatir(noeud: unknown, chemin = ''): ErreurSaisie[] {
  if (!noeud || typeof noeud !== 'object') return [];
  const { message, type } = noeud as { message?: unknown; type?: unknown };
  if (typeof type === 'string') {
    return [
      {
        chemin,
        message:
          typeof message === 'string' && message.trim()
            ? message
            : MESSAGE_PAR_DEFAUT,
      },
    ];
  }
  return Object.entries(noeud).flatMap(([cle, valeur]) =>
    cle === 'ref' ? [] : aplatir(valeur, chemin ? `${chemin}.${cle}` : cle),
  );
}

type Resolveur = (
  valeurs: unknown,
  contexte: unknown,
  options: { names: string[]; fields: unknown; criteriaMode?: string },
) => Promise<{ errors?: unknown }>;

/**
 * Le résolveur est relu directement : depuis un gestionnaire de clic,
 * `form.formState.errors` est un proxy vide, et `trigger()` ne dit pas quels
 * champs sont en cause.
 */
async function erreursDuResolveur<T extends FieldValues>(
  form: UseFormReturn<T>,
  champs: string[],
): Promise<unknown> {
  const { _options: options, _fields: champsConnus } =
    form.control as unknown as {
      _options?: { resolver?: Resolveur; context?: unknown };
      _fields?: unknown;
    };
  if (!options?.resolver) return null;
  const { errors } = await options.resolver(form.getValues(), options.context, {
    names: champs,
    fields: champsConnus ?? {},
    criteriaMode: 'firstError',
  });
  return errors ?? null;
}
