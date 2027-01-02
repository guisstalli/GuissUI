'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  type FieldPath,
  FormProvider,
  useForm,
  useFormContext,
  useWatch,
} from 'react-hook-form';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can/can';
import {
  ChampSaisie,
  LigneLue,
} from '@/components/ui/champ-saisie/champ-saisie';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { PhoneInput } from '@/components/ui/form/phone-input';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { useNotifications } from '@/components/ui/notifications';
import { paths } from '@/config/paths';
import type { DossierConducteur } from '@/features/drivers/api/get-dossier-conducteur';
import { useRestoreDriver } from '@/features/drivers/api/restore-driver';
import { ChampsPermis } from '@/features/drivers/components/champs-permis';
import {
  DOMMAGE_CORPOREL_LABELS,
  DOMMAGE_MATERIEL_LABELS,
} from '@/features/drivers/types/accidents';
import {
  avisPermis,
  type ChampPermis,
  CHAMPS_PERMIS,
  champsVisibles,
  lirePermis,
  permisDepuisFiche,
} from '@/features/drivers/types/permis';
import type { Driver } from '@/features/drivers/types/schemas';
import { useRetirerStatutConducteur } from '@/features/patients/api/corriger-dossier';
import {
  TelephoneConnu,
  useTelephoneConnu,
} from '@/features/patients/components/telephone-connu';
import type { Patient } from '@/features/patients/types/types';
import { SiteSelector } from '@/features/sites/components/site-selector';
import { useGardeNavigation } from '@/hooks/use-garde-navigation';
import { erreursParChamp } from '@/utils/erreurs-formulaire';
import {
  AGE_FORMULAIRE_ADULTE,
  AGE_MINIMAL_PERMIS,
  ageLe,
  ecrireTelephone,
  jourEnClair,
  SEXES,
} from '@/utils/fiche-patient';

import {
  type Acquis,
  EchecIdentite,
  enregistrerIdentite,
  MOTIFS_NAISSANCE,
  type PartieIdentite,
  saisieDepuis,
  type SaisieIdentite,
  schemaIdentite,
} from './identite';

const RUBRIQUES_PERMIS: { titre: string; champs: ChampPermis[] }[] = [
  {
    titre: 'Permis',
    champs: [
      'numero_permis',
      'type_permis',
      'autre_type_permis',
      'date_delivrance_permis',
      'date_peremption_permis',
    ],
  },
  {
    titre: 'Activité et profil',
    champs: [
      'annees_experience',
      'transporteur_professionnel',
      'service',
      'type_vehicule_conduit',
      'type_instruction_suivie',
      'niveau_instruction',
      'zone_de_residence',
      'prise_en_charge',
    ],
  },
];

const OUI_NON = [
  { valeur: 'oui', libelle: 'Oui' },
  { valeur: 'non', libelle: 'Non' },
];
const enOptions = (libelles: Record<string, string>) =>
  Object.entries(libelles).map(([valeur, libelle]) => ({ valeur, libelle }));

const NOM_PARTIE: Record<PartieIdentite, string> = {
  naissance: 'la date de naissance',
  civil: "l'état civil et le contact",
  permis: 'le permis',
  accidents: 'les accidents',
};

/** Champ de l'API vers champ du formulaire. */
const CHAMP_API: Record<string, FieldPath<SaisieIdentite>> = {
  last_name: 'nom',
  name: 'prenom',
  date_de_naissance: 'naissance',
  sex: 'sexe',
  phone_number: 'telephone',
  guardian_phone_number: 'tuteur',
  site: 'site',
  nombre_accidents: 'accidents.nombre',
  date_dernier_accident: 'accidents.date',
  corporel_dommage_type: 'accidents.corporelType',
  materiel_dommage_type: 'accidents.materielType',
  ...Object.fromEntries(
    CHAMPS_PERMIS.map((champ) => [champ, `permis.${champ}` as const]),
  ),
};

interface OngletIdentiteProps {
  patient: Patient;
  dossier: DossierConducteur | undefined;
  /** Le dossier conducteur n'a pas pu être lu : on ne le remplace pas par rien. */
  dossierEnEchec: boolean;
  onRecharger: () => void;
  /** Arrivée par `?edit=true` (anciens liens). */
  modifierDEmblee?: boolean;
}

export function OngletIdentite({
  patient,
  dossier,
  dossierEnEchec,
  onRecharger,
  modifierDEmblee = false,
}: OngletIdentiteProps) {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  const driver = dossier?.etat === 'actif' ? dossier.driver : null;

  const [edition, setEdition] = useState(modifierDEmblee);
  const [ajout, setAjout] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const conduite = Boolean(driver) || ajout;
  const { adult = 0, child = 0 } = patient.examens_count ?? {};
  const acquis = useRef<Acquis>({
    saisie: saisieDepuis(patient, driver),
    driverId: driver?.id ?? null,
  });

  const contexte = useRef({ aDesExamens: false, conduite: false });
  contexte.current = { aDesExamens: adult + child > 0, conduite };
  const form = useForm<SaisieIdentite>({
    resolver: (valeurs, ...reste) =>
      zodResolver(
        schemaIdentite(() => ({
          ...contexte.current,
          naissance: acquis.current.saisie.naissance,
        })),
      )(valeurs, ...reste),
    defaultValues: acquis.current.saisie,
  });
  const { isDirty } = form.formState;
  useGardeNavigation(
    () => edition && isDirty,
    'Des modifications de cette fiche ne sont pas enregistrées.',
  );

  // Hors modification, le formulaire suit la fiche ; pendant, il garde la saisie.
  useEffect(() => {
    if (edition && isDirty) return;
    acquis.current = {
      saisie: saisieDepuis(patient, driver),
      driverId: driver?.id ?? null,
    };
    form.reset(acquis.current.saisie);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- au changement de la fiche seulement
  }, [patient, driver]);

  const fermer = () => {
    form.reset(saisieDepuis(patient, driver));
    setEdition(false);
    setAjout(false);
  };

  const perimer = () =>
    Promise.all(
      [
        'patient',
        'patients',
        'drivers',
        'qualite',
        'accidents-confirmation',
      ].map((cle) => queryClient.invalidateQueries({ queryKey: [cle] })),
    );

  const enregistrer = form.handleSubmit(async (saisie) => {
    setEnvoi(true);
    try {
      await enregistrerIdentite({
        patientId: patient.id,
        saisie,
        acquis: acquis.current,
        conduite,
      });
      await perimer();
      setEdition(false);
      setAjout(false);
      addNotification({
        type: 'success',
        title: 'Fiche enregistrée',
        message: `La fiche de ${saisie.prenom} ${saisie.nom} est à jour.`,
      });
    } catch (echec) {
      if (!(echec instanceof EchecIdentite)) throw echec;
      montrerRefus(echec);
    } finally {
      setEnvoi(false);
    }
  });

  const montrerRefus = ({ partie, cause, enPartie }: EchecIdentite) => {
    const parChamp = Object.entries(erreursParChamp(cause)).flatMap(
      ([champ, message]) =>
        CHAMP_API[champ] ? [[CHAMP_API[champ], message] as const] : [],
    );
    parChamp.forEach(([champ, message]) => form.setError(champ, { message }));
    const detail = (cause as { data?: { detail?: unknown } })?.data?.detail;
    if (partie === 'naissance' && parChamp.length === 0) {
      form.setError('naissance', {
        message:
          typeof detail === 'string'
            ? detail
            : "La date de naissance n'a pas pu être corrigée.",
      });
    }
    addNotification({
      type: 'error',
      title: enPartie ? 'Fiche enregistrée en partie' : 'Fiche non enregistrée',
      message: `L'enregistrement s'est arrêté sur ${NOM_PARTIE[partie]}. Corrigez, puis enregistrez à nouveau.`,
    });
    if (enPartie) void perimer();
  };

  const actions = edition ? (
    <div className="flex gap-2">
      <Button type="button" variant="ghost" disabled={envoi} onClick={fermer}>
        Annuler
      </Button>
      <Button type="submit" isLoading={envoi} disabled={envoi}>
        Enregistrer
      </Button>
    </div>
  ) : (
    <Can permission="patients:edit">
      <Button type="button" variant="outline" onClick={() => setEdition(true)}>
        Modifier
      </Button>
    </Can>
  );

  return (
    <FormProvider {...form}>
      <form
        noValidate
        aria-label="Identité du patient"
        onSubmit={enregistrer}
        className="grid items-start gap-4 lg:grid-cols-2"
      >
        <div className="flex flex-col gap-4">
          <Carte titre="État civil et contact" action={actions}>
            {edition ? (
              <ChampsCivils
                patient={patient}
                aDesExamens={contexte.current.aDesExamens}
                naissanceEnregistree={acquis.current.saisie.naissance}
              />
            ) : (
              <CivilLu patient={patient} />
            )}
          </Carte>
          {conduite && (
            <Carte titre="État et accidents">
              {edition ? (
                <ChampsAccidents />
              ) : (
                driver && <AccidentsLus driver={driver} />
              )}
            </Carte>
          )}
        </div>

        {dossierEnEchec ? (
          <Bandeau
            ton="anormal"
            action={
              <Button type="button" variant="outline" onClick={onRecharger}>
                Réessayer
              </Button>
            }
          >
            Le dossier de conduite n&apos;a pas pu être chargé.
          </Bandeau>
        ) : !dossier ? (
          <Carte titre="Conduite">
            <div
              role="status"
              className="flex h-24 items-center justify-center"
            >
              <Loader2
                className="size-5 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
              <span className="sr-only">Chargement du dossier de conduite</span>
            </div>
          </Carte>
        ) : conduite ? (
          <Conduite patient={patient} driver={driver} edition={edition} />
        ) : dossier.etat === 'archive' ? (
          <StatutRetire driverId={dossier.driverId} />
        ) : (
          (ageLe(patient.date_de_naissance) ?? 0) >= AGE_MINIMAL_PERMIS && (
            <Carte titre="Conduite">
              <SansPermis titre="Pas de permis enregistré">
                <Can permission="patients:edit">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setAjout(true);
                      setEdition(true);
                    }}
                  >
                    Ajouter un permis
                  </Button>
                </Can>
              </SansPermis>
            </Carte>
          )
        )}
      </form>
    </FormProvider>
  );
}

function Carte({
  titre,
  action,
  children,
}: {
  titre: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={titre}
      className="rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 sm:px-5">
        <h2 className="text-[15px] font-semibold">{titre}</h2>
        {action}
      </div>
      <div className="px-4 py-2 sm:px-5">{children}</div>
    </section>
  );
}

const SansPermis = ({
  titre,
  texte,
  children,
}: {
  titre: string;
  texte?: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col items-center gap-2 py-6 text-center text-[13px] text-muted-foreground">
    <p className="text-sm font-medium text-foreground">{titre}</p>
    {texte && <p>{texte}</p>}
    {children}
  </div>
);

// =============================================================================
// ÉTAT CIVIL ET CONTACT
// =============================================================================

function CivilLu({ patient }: { patient: Patient }) {
  return (
    <dl>
      <LigneLue libelle="Nom">{patient.last_name}</LigneLue>
      <LigneLue libelle="Prénom">{patient.name}</LigneLue>
      <LigneLue libelle="Date de naissance">
        {jourEnClair(patient.date_de_naissance)}
        {patient.date_naissance_approximative && ' (approximative)'}
      </LigneLue>
      <LigneLue libelle="Sexe">
        {SEXES.find(({ valeur }) => valeur === patient.sex)?.libelle}
      </LigneLue>
      <LigneLue libelle="Téléphone">
        {ecrireTelephone(patient.phone_number)}
      </LigneLue>
      {(!patient.is_adult || patient.guardian_phone_number) && (
        <LigneLue libelle="Téléphone du parent ou tuteur">
          {ecrireTelephone(patient.guardian_phone_number)}
        </LigneLue>
      )}
      <LigneLue libelle="Site de rattachement">{patient.site_libelle}</LigneLue>
    </dl>
  );
}

/** Lit et écrit un champ du formulaire, avec son message. */
function useChamp() {
  const { getFieldState, formState, setValue, clearErrors, control } =
    useFormContext<SaisieIdentite>();
  const saisie = useWatch({ control }) as SaisieIdentite;
  const changer = (champ: FieldPath<SaisieIdentite>, valeur: unknown) => {
    setValue(champ, valeur as never, { shouldDirty: true });
    clearErrors(champ);
  };
  const erreur = (champ: FieldPath<SaisieIdentite>) =>
    getFieldState(champ, formState).error?.message;
  return { saisie, changer, erreur };
}

function ChampsCivils({
  patient,
  aDesExamens,
  naissanceEnregistree,
}: {
  patient: Patient;
  aDesExamens: boolean;
  naissanceEnregistree: string;
}) {
  const { saisie, changer, erreur } = useChamp();
  const connu = useTelephoneConnu(saisie.telephone, patient.id);
  const age = ageLe(saisie.naissance);
  const enfant = age !== null && age < AGE_FORMULAIRE_ADULTE;
  const texte = (champ: 'nom' | 'prenom' | 'motifAutre', libelle: string) => (
    <ChampSaisie
      disposition="ligne"
      libelle={libelle}
      obligatoire
      maxLength={champ === 'motifAutre' ? 200 : 100}
      valeur={saisie[champ]}
      onChange={(valeur) => changer(champ, valeur)}
      erreur={erreur(champ)}
    />
  );
  const telephone = (
    champ: 'telephone' | 'tuteur',
    libelle: string,
    suite?: ReactNode,
  ) => (
    <ChampSaisie
      disposition="ligne"
      libelle={libelle}
      valeur={saisie[champ]}
      onChange={(valeur) => changer(champ, valeur)}
      erreur={erreur(champ)}
      rendre={(attributs) => (
        <PhoneInput
          {...attributs}
          placeholder="77 000 00 00"
          value={saisie[champ]}
          onChange={(valeur: string) => {
            if (valeur !== saisie[champ]) changer(champ, valeur);
          }}
        />
      )}
    >
      {suite}
    </ChampSaisie>
  );

  return (
    <>
      {texte('nom', 'Nom')}
      {texte('prenom', 'Prénom')}
      <ChampSaisie
        disposition="ligne"
        libelle="Date de naissance"
        obligatoire
        type="date"
        valeur={saisie.naissance}
        onChange={(valeur) => changer('naissance', valeur)}
        erreur={erreur('naissance')}
      />
      {aDesExamens && saisie.naissance !== naissanceEnregistree && (
        <>
          <ChampSaisie
            disposition="ligne"
            libelle="Motif du changement de date"
            obligatoire
            options={MOTIFS_NAISSANCE.map((motif) => ({
              valeur: motif,
              libelle: motif === 'Autre' ? 'Autre (préciser)' : motif,
            }))}
            valeur={saisie.motif}
            onChange={(valeur) => changer('motif', valeur)}
            erreur={erreur('motif')}
          />
          {saisie.motif === 'Autre' && texte('motifAutre', 'Préciser le motif')}
        </>
      )}
      <div className="flex items-center justify-between gap-4 border-t border-border py-2.5 text-sm">
        <label htmlFor="approximative" className="text-muted-foreground">
          Date approximative
        </label>
        <Checkbox
          id="approximative"
          checked={saisie.approximative}
          onCheckedChange={(coche) => changer('approximative', coche === true)}
        />
      </div>
      <ChampSaisie
        disposition="ligne"
        libelle="Sexe"
        obligatoire
        options={SEXES}
        valeur={saisie.sexe}
        // Un sexe enregistré se change, il ne s'efface pas.
        onChange={(valeur) => valeur && changer('sexe', valeur)}
        erreur={erreur('sexe')}
      />
      {telephone(
        'telephone',
        'Téléphone',
        connu && (
          <TelephoneConnu
            patient={connu}
            onRestaure={(id) =>
              window.open(
                paths.patients.detail.getHref(id),
                '_blank',
                'noopener',
              )
            }
            onAutrePersonne={() => changer('telephone', '')}
          />
        ),
      )}
      {(enfant || saisie.tuteur) &&
        telephone('tuteur', 'Téléphone du parent ou tuteur')}
      <div className="flex flex-col gap-1 border-t border-border py-1.5 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <span id="libelle-site" className="text-muted-foreground">
          Site de rattachement
        </span>
        <div
          role="group"
          aria-labelledby="libelle-site"
          className="w-full sm:w-60"
        >
          <SiteSelector
            value={saisie.site}
            onChange={(site) => changer('site', site)}
            placeholder={patient.site_libelle ?? undefined}
          />
          {erreur('site') && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {erreur('site')}
            </p>
          )}
        </div>
      </div>
    </>
  );
}

// =============================================================================
// CONDUITE
// =============================================================================

function Conduite({
  patient,
  driver,
  edition,
}: {
  patient: Patient;
  driver: Driver | null;
  edition: boolean;
}) {
  const [retrait, setRetrait] = useState(false);
  const [motif, setMotif] = useState('');
  const retirer = useRetirerStatutConducteur({
    onSuccess: () => setRetrait(false),
  });
  const naissance = useWatch<SaisieIdentite, 'naissance'>({
    name: 'naissance',
  });
  const permis = driver && permisDepuisFiche(driver);
  const avis = permis ? avisPermis(permis, patient.date_de_naissance) : {};

  return (
    <Carte
      titre="Conduite"
      action={
        driver &&
        !edition &&
        !retrait && (
          <Can permission="patients:edit">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setRetrait(true)}
            >
              Retirer le statut
            </Button>
          </Can>
        )
      }
    >
      {retrait && !edition && (
        <div className="-mx-4 -mt-2 mb-2 flex flex-wrap items-end gap-3 border-b border-border bg-surface-muted px-4 py-3 sm:-mx-5 sm:px-5">
          <div className="min-w-0 flex-1 basis-52">
            <ChampSaisie
              libelle="Motif du retrait (facultatif)"
              maxLength={200}
              valeur={motif}
              onChange={setMotif}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setRetrait(false);
              setMotif('');
            }}
          >
            Annuler
          </Button>
          <Button
            type="button"
            isLoading={retirer.isPending}
            disabled={retirer.isPending}
            onClick={() =>
              retirer.mutate({ patientId: patient.id, motif: motif.trim() })
            }
          >
            Retirer le statut
          </Button>
        </div>
      )}
      {RUBRIQUES_PERMIS.map(({ titre, champs }) => (
        <div key={titre} className="py-1">
          <LibelleSection className="pb-1 pt-2">{titre}</LibelleSection>
          {edition || !permis ? (
            <ChampsPermis
              disposition="ligne"
              patientId={patient.id}
              naissance={naissance}
              champs={champs}
            />
          ) : (
            <dl>
              {champsVisibles(permis)
                .filter(({ champ }) => champs.includes(champ))
                .map((definition) => (
                  <LigneLue
                    key={definition.champ}
                    libelle={definition.libelle}
                    avis={avis[definition.champ]}
                  >
                    {lirePermis(definition, permis)}
                  </LigneLue>
                ))}
            </dl>
          )}
        </div>
      ))}
    </Carte>
  );
}

function StatutRetire({ driverId }: { driverId: number }) {
  const { addNotification } = useNotifications();
  const rendre = useRestoreDriver({
    mutationConfig: {
      onSuccess: () =>
        addNotification({
          type: 'success',
          title: 'Statut conducteur rendu',
          message: 'Le dossier de conduite est revenu tel quel.',
        }),
    },
  });
  return (
    <Carte titre="Conduite">
      <SansPermis
        titre="Statut conducteur retiré"
        texte="Le dossier est archivé ; il revient tel quel."
      >
        <Can permission="patients:restore">
          <Button
            type="button"
            variant="outline"
            isLoading={rendre.isPending}
            disabled={rendre.isPending}
            onClick={() => rendre.mutate(driverId)}
          >
            Rendre le statut
          </Button>
        </Can>
      </SansPermis>
    </Carte>
  );
}

// =============================================================================
// ACCIDENTS
// =============================================================================

const lireDommage = (
  present: boolean | null | undefined,
  type: string | null | undefined,
  libelles: Record<string, string>,
) => {
  if (present === null || present === undefined) return '';
  if (!present) return 'Non';
  return type ? `Oui, ${(libelles[type] ?? type).toLowerCase()}` : 'Oui';
};

function AccidentsLus({ driver }: { driver: Driver }) {
  return (
    <dl>
      <LigneLue libelle="Nombre d'accidents">
        {driver.nombre_accidents === 0
          ? 'Aucun'
          : driver.nombre_accidents?.toString()}
      </LigneLue>
      <LigneLue libelle="Date du dernier accident">
        {jourEnClair(driver.date_dernier_accident)}
      </LigneLue>
      <LigneLue libelle="Dommage corporel (ITT)">
        {lireDommage(
          driver.corporel_dommage,
          driver.corporel_dommage_type,
          DOMMAGE_CORPOREL_LABELS,
        )}
      </LigneLue>
      <LigneLue libelle="Dommage matériel">
        {lireDommage(
          driver.materiel_dommage,
          driver.materiel_dommage_type,
          DOMMAGE_MATERIEL_LABELS,
        )}
      </LigneLue>
    </dl>
  );
}

function ChampsAccidents() {
  const { saisie, changer, erreur } = useChamp();
  const { accidents } = saisie;
  const champ = (
    nom: keyof typeof accidents,
    libelle: string,
    reste: Partial<Parameters<typeof ChampSaisie>[0]> = {},
  ) => (
    <ChampSaisie
      disposition="ligne"
      libelle={libelle}
      valeur={accidents[nom]}
      onChange={(valeur) => changer(`accidents.${nom}`, valeur)}
      erreur={erreur(`accidents.${nom}`)}
      {...reste}
    />
  );
  return (
    <>
      {champ('nombre', "Nombre d'accidents", { type: 'number' })}
      {champ('date', 'Date du dernier accident', { type: 'date' })}
      {champ('corporel', 'Dommage corporel', { options: OUI_NON })}
      {accidents.corporel === 'oui' &&
        champ('corporelType', "Durée de l'ITT", {
          options: enOptions(DOMMAGE_CORPOREL_LABELS),
        })}
      {champ('materiel', 'Dommage matériel', { options: OUI_NON })}
      {accidents.materiel === 'oui' &&
        champ('materielType', 'Gravité du dommage matériel', {
          options: enOptions(DOMMAGE_MATERIEL_LABELS),
        })}
    </>
  );
}
