'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { ArrowRight, Check, Truck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, FormProvider, useForm } from 'react-hook-form';
import { isValidPhoneNumber } from 'react-phone-number-input';
import { z } from 'zod';

import { ChampSitePatient } from '@/components/site-patient/champ-site-patient';
import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { PhoneInput } from '@/components/ui/form/phone-input';
import { useNotifications } from '@/components/ui/notifications';
import { Segments } from '@/components/ui/segments/segments';
import { paths } from '@/config/paths';
import { useCreateDriver } from '@/features/drivers/api/create-driver';
import { ChampsPermis } from '@/features/drivers/components/champs-permis';
import {
  type ChampPermis,
  CHAMPS_PERMIS,
  erreursPermis,
  PERMIS_VIDE,
  permisPourApi,
  PermisSaisieSchema,
} from '@/features/drivers/types/permis';
import { useOuvrirExamen } from '@/features/exams/api/ouvrir-examen';
import { useCreatePatient } from '@/features/patients/api/create-patient';
import {
  type Candidat,
  candidatsQueryOptions,
} from '@/features/patients/api/find-candidats';
import { lookupTelephoneQueryOptions } from '@/features/patients/api/lookup-telephone';
import {
  candidatsAMontrer,
  FichesProches,
  rechercheDepuis,
} from '@/features/patients/components/fiches-proches';
import {
  TelephoneConnu,
  useTelephoneConnu,
} from '@/features/patients/components/telephone-connu';
import type { PatientExistant, Sex } from '@/features/patients/types/types';
import { useSiteSuggestionDuJour } from '@/features/sites/api/get-site-suggestion';
import { SiteSelector } from '@/features/sites/components/site-selector';
import { lienExamen, useDroitsExamen } from '@/lib/droits-examen';
import { cn } from '@/lib/utils';
import { erreursParChamp } from '@/utils/erreurs-formulaire';
import {
  AGE_FORMULAIRE_ADULTE,
  AGE_MINIMAL_PERMIS,
  ageLe,
  jourEnClair,
  SEXES,
} from '@/utils/fiche-patient';
import {
  champsSitePatient,
  exigerSitePatient,
  sitePatientPourApi,
} from '@/utils/site-patient';

const TELEPHONE_INVALIDE = 'Numéro invalide : 9 chiffres, ex. 77 123 45 67.';
const NUMERO_PRIS =
  'Ce numéro appartient déjà à une autre fiche : ouvrez-la, ou laissez le champ vide.';
const AGE_MAX = 150;

const champs = z.object({
  telephone: z.string(),
  nom: z.string(),
  prenom: z.string(),
  /** Date inconnue : on écrit l'âge, et la date est estimée. */
  parAge: z.boolean(),
  naissance: z.string(),
  age: z.string(),
  sexe: z.string(),
  tuteur: z.string(),
  ...champsSitePatient,
  conducteur: z.boolean(),
  permis: PermisSaisieSchema,
});
type Saisie = z.infer<typeof champs>;

const VIDE: Saisie = {
  telephone: '',
  nom: '',
  prenom: '',
  parAge: false,
  naissance: '',
  age: '',
  sexe: '',
  tuteur: '',
  site: null,
  site_inconnu_motif: null,
  conducteur: false,
  permis: PERMIS_VIDE,
};

/** Date saisie, ou « aujourd'hui moins N ans » quand seul l'âge est connu. */
function naissanceDe({
  parAge,
  age,
  naissance,
}: Pick<Saisie, 'parAge' | 'age' | 'naissance'>): string {
  if (!parAge) return naissance;
  return /^\d{1,3}$/.test(age.trim()) && Number(age) <= 120
    ? dayjs().subtract(Number(age), 'year').format('YYYY-MM-DD')
    : '';
}

const ageSaisi = (saisie: Pick<Saisie, 'parAge' | 'age' | 'naissance'>) => {
  const age = ageLe(naissanceDe(saisie));
  return age !== null && age >= 0 && age <= AGE_MAX ? age : null;
};
const estEnfant = (age: number | null) =>
  age !== null && age < AGE_FORMULAIRE_ADULTE;
const peutConduire = (age: number | null) =>
  age === null || age >= AGE_MINIMAL_PERMIS;

const schema = champs.superRefine((saisie, ctx) => {
  const refuser = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
  const age = ageSaisi(saisie);

  if (!saisie.nom.trim()) refuser(['nom'], 'Écrivez le nom.');
  if (!saisie.prenom.trim()) refuser(['prenom'], 'Écrivez le prénom.');
  if (saisie.parAge) {
    if (age === null) refuser(['age'], "Écrivez l'âge en années.");
  } else if (saisie.naissance > dayjs().format('YYYY-MM-DD')) {
    refuser(
      ['naissance'],
      "La date de naissance ne peut pas être après aujourd'hui.",
    );
  } else if (age === null) {
    refuser(['naissance'], 'Écrivez une date valide (JJ/MM/AAAA).');
  }
  if (!saisie.sexe) refuser(['sexe'], 'Choisissez le sexe.');
  if (saisie.telephone && !isValidPhoneNumber(saisie.telephone)) {
    refuser(['telephone'], TELEPHONE_INVALIDE);
  }
  if (estEnfant(age) && saisie.tuteur && !isValidPhoneNumber(saisie.tuteur)) {
    refuser(['tuteur'], TELEPHONE_INVALIDE);
  }
  exigerSitePatient(saisie, ctx);
  if (saisie.conducteur && peutConduire(age)) {
    Object.entries(erreursPermis(saisie.permis, naissanceDe(saisie))).forEach(
      ([champ, message]) => refuser(['permis', champ], message),
    );
  }
});

interface NouveauPatientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Une seule fenêtre pour tout le monde : le type vient de l'âge, et
 * « Conducteur » est une case. Enregistrer crée la fiche ET son examen.
 *
 * Placée dans `src/app` : elle réunit patients, conducteurs, examens et sites.
 */
export function NouveauPatientDialog({
  open,
  onOpenChange,
}: NouveauPatientDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[92vh] overflow-y-auto sm:max-w-[680px]"
        // Un clic à côté ne doit pas effacer la saisie.
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Nouveau patient</DialogTitle>
          <DialogDescription>
            Commencez par le téléphone : s&apos;il est connu, la fiche
            s&apos;ouvre tout de suite.
          </DialogDescription>
        </DialogHeader>
        <FormulaireNouveauPatient onFerme={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function FormulaireNouveauPatient({ onFerme }: { onFerme: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  const droits = useDroitsExamen();
  const creerPatient = useCreatePatient();
  const creerConducteur = useCreateDriver();
  const ouvrirExamen = useOuvrirExamen();
  const suggestionSite = useSiteSuggestionDuJour();

  const form = useForm<Saisie>({
    resolver: zodResolver(schema),
    defaultValues: VIDE,
  });
  const { control, formState, setError, setValue, clearErrors } = form;
  const saisie = form.watch();
  const { errors, isSubmitting } = formState;

  const age = ageSaisi(saisie);
  const naissance = naissanceDe(saisie);
  const enfant = estEnfant(age);
  const conduite = peutConduire(age);
  const siteInconnu = typeof saisie.site_inconnu_motif === 'string';

  const connu = useTelephoneConnu(saisie.telephone);
  const [numeroRetire, setNumeroRetire] = useState('');
  const [proches, setProches] = useState<Candidat[]>([]);
  // Identité pour laquelle l'agent a répondu « C'est une autre personne ».
  const [identiteVue, setIdentiteVue] = useState('');
  const identite = JSON.stringify([
    saisie.nom.trim().toLowerCase(),
    saisie.prenom.trim().toLowerCase(),
    naissance.slice(0, 4),
  ]);

  const ecrire = (
    champ: 'telephone' | 'nom' | 'prenom' | 'naissance' | 'age' | 'tuteur',
    valeur: string,
  ) => {
    setValue(champ, valeur, { shouldDirty: true });
    clearErrors(champ);
    if (champ !== 'telephone' && champ !== 'tuteur') setProches([]);
  };

  /** Le dialogue se ferme d'abord : naviguer pendant qu'il se démonte laisse la page inerte. */
  const allerA = (adresse: string) => {
    onFerme();
    requestAnimationFrame(() => router.push(adresse));
  };

  const numeroDejaPris = async (telephone: string) => {
    if (!telephone) return false;
    const trouve: PatientExistant | null = await queryClient
      .fetchQuery(lookupTelephoneQueryOptions(telephone))
      .then((r) => r.patient_existant)
      // Le contrôle est un confort : l'API refuse de toute façon un doublon.
      .catch(() => null);
    return trouve !== null;
  };

  const chercherProches = (valeurs: Saisie) =>
    queryClient
      .fetchQuery(
        candidatsQueryOptions(
          rechercheDepuis({
            nom: valeurs.nom,
            prenom: valeurs.prenom,
            naissance,
            telephone: valeurs.telephone,
          }),
        ),
      )
      .then(candidatsAMontrer)
      .catch(() => []);

  const creerFiche = async (valeurs: Saisie) => {
    const patient = {
      last_name: valeurs.nom.trim(),
      name: valeurs.prenom.trim(),
      date_de_naissance: naissance,
      sex: valeurs.sexe as Sex,
      phone_number: valeurs.telephone || undefined,
      ...(valeurs.parAge && { date_naissance_approximative: true }),
      ...(enfant &&
        valeurs.tuteur && { guardian_phone_number: valeurs.tuteur }),
      ...sitePatientPourApi(valeurs),
    };
    if (valeurs.conducteur && conduite) {
      const fiche = await creerConducteur.mutateAsync({
        ...permisPourApi(valeurs.permis),
        patient,
      });
      return fiche.patient;
    }
    return creerPatient.mutateAsync(patient);
  };

  const montrerRefus = (erreur: unknown) => {
    const { data } = (erreur ?? {}) as {
      data?: { detail?: unknown; extra?: { code?: string } };
    };
    if (data?.extra?.code === 'patient_en_corbeille') {
      setError('telephone', { message: String(data.detail) });
    }
    Object.entries(erreursParChamp(erreur)).forEach(([chemin, message]) => {
      const champ = chemin.replace(/^patient\./, '');
      const connu = CHAMPS_DE_L_API[champ];
      if (connu) setError(connu, { message });
      else if (CHAMPS_PERMIS.includes(champ as ChampPermis)) {
        setError(`permis.${champ as ChampPermis}`, { message });
      }
    });
  };

  const enregistrer = form.handleSubmit(async (valeurs) => {
    if (await numeroDejaPris(valeurs.telephone)) {
      setError('telephone', { message: NUMERO_PRIS });
      return;
    }
    if (identiteVue !== identite) {
      const trouves = await chercherProches(valeurs);
      setProches(trouves);
      if (trouves.length > 0) return;
    }

    let fiche: { id: number; is_adult: boolean };
    try {
      fiche = await creerFiche(valeurs);
    } catch (erreur) {
      montrerRefus(erreur);
      return;
    }

    if (!valeurs.site || !droits.creer) {
      allerA(paths.patients.detail.getHref(fiche.id));
      return;
    }
    try {
      const examen = await ouvrirExamen.mutateAsync({
        patientId: fiche.id,
        estAdulte: fiche.is_adult,
        siteId: valeurs.site,
      });
      allerA(
        lienExamen(
          { id: examen.id, estAdulte: fiche.is_adult, termine: false },
          false,
        ),
      );
    } catch {
      addNotification({
        type: 'warning',
        title: 'Fiche créée, examen non ouvert',
        message: "Ouvrez l'examen depuis la fiche du patient.",
      });
      allerA(paths.patients.detail.getHref(fiche.id));
    }
  });

  const libelleBouton =
    siteInconnu || !droits.creer
      ? 'Créer la fiche'
      : droits.saisir
        ? "Créer et commencer l'examen"
        : "Créer et ouvrir l'examen";

  return (
    <FormProvider {...form}>
      <form
        onSubmit={enregistrer}
        noValidate
        className="flex flex-col gap-4 pt-1"
      >
        <ChampSaisie
          libelle="Téléphone du patient (facultatif)"
          valeur={saisie.telephone}
          onChange={(valeur) => ecrire('telephone', valeur)}
          erreur={errors.telephone?.message}
          rendre={(attributs) => (
            <PhoneInput
              {...attributs}
              placeholder="77 000 00 00"
              value={saisie.telephone}
              onChange={(valeur: string) => {
                if (valeur === saisie.telephone) return;
                ecrire('telephone', valeur);
                setNumeroRetire('');
              }}
            />
          )}
        >
          {numeroRetire && !saisie.telephone && (
            <p role="status" className="text-xs text-muted-foreground">
              Numéro retiré (il appartient déjà à {numeroRetire}) : laissez le
              champ vide.
            </p>
          )}
          {connu && (
            <TelephoneConnu
              patient={connu}
              onRestaure={(id) => allerA(paths.patients.detail.getHref(id))}
              onAutrePersonne={() => {
                setNumeroRetire(connu.full_name);
                ecrire('telephone', '');
              }}
            />
          )}
        </ChampSaisie>

        <div className="flex flex-col gap-2">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <ChampSaisie
              libelle="Nom"
              obligatoire
              maxLength={100}
              valeur={saisie.nom}
              onChange={(valeur) => ecrire('nom', valeur)}
              erreur={errors.nom?.message}
            />
            <ChampSaisie
              libelle="Prénom"
              obligatoire
              maxLength={100}
              valeur={saisie.prenom}
              onChange={(valeur) => ecrire('prenom', valeur)}
              erreur={errors.prenom?.message}
            />
          </div>
          {proches.length > 0 && identiteVue !== identite && (
            <FichesProches
              candidats={proches}
              onAutrePersonne={() => setIdentiteVue(identite)}
            />
          )}
        </div>

        <div className="grid items-start gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            {saisie.parAge ? (
              <ChampSaisie
                key="age"
                libelle="Âge (en années)"
                obligatoire
                type="number"
                indice="ex. 34"
                valeur={saisie.age}
                onChange={(valeur) => ecrire('age', valeur)}
                erreur={errors.age?.message}
              />
            ) : (
              <ChampSaisie
                key="naissance"
                libelle="Date de naissance"
                obligatoire
                type="date"
                max={dayjs().format('YYYY-MM-DD')}
                valeur={saisie.naissance}
                onChange={(valeur) => ecrire('naissance', valeur)}
                erreur={errors.naissance?.message}
              />
            )}
            {saisie.parAge && age !== null && (
              <p role="status" className="text-xs text-muted-foreground">
                Date approximative : {jourEnClair(naissance)} (
                {saisie.sexe === 'F'
                  ? 'née'
                  : saisie.sexe === 'H'
                    ? 'né'
                    : 'né(e)'}{' '}
                vers {naissance.slice(0, 4)}).
              </p>
            )}
            <button
              type="button"
              className="min-h-6 self-start text-[13px] text-primary underline"
              onClick={() => {
                setValue('parAge', !saisie.parAge);
                clearErrors(['age', 'naissance']);
              }}
            >
              {saisie.parAge
                ? 'Saisir la date de naissance'
                : "Date inconnue : saisir l'âge"}
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium" aria-hidden="true">
              Sexe
            </span>
            <Controller
              control={control}
              name="sexe"
              render={({ field }) => (
                <Segments
                  libelle="Sexe (obligatoire)"
                  usage="reponse"
                  pleineLargeur
                  options={SEXES}
                  valeur={field.value as Sex}
                  onChange={(valeur) => {
                    field.onChange(valeur);
                    clearErrors('sexe');
                  }}
                />
              )}
            />
            {errors.sexe && (
              <p role="alert" className="text-xs text-danger">
                {errors.sexe.message}
              </p>
            )}
          </div>
        </div>

        {enfant && (
          <ChampSaisie
            libelle="Téléphone du parent ou tuteur (facultatif)"
            valeur={saisie.tuteur}
            onChange={(valeur) => ecrire('tuteur', valeur)}
            erreur={errors.tuteur?.message}
            rendre={(attributs) => (
              <PhoneInput
                {...attributs}
                placeholder="77 000 00 00"
                value={saisie.tuteur}
                onChange={(valeur: string) => ecrire('tuteur', valeur)}
              />
            )}
          />
        )}

        <ChampSitePatient
          suggestion={
            suggestionSite.data?.site
              ? {
                  site: suggestionSite.data.site,
                  libelle_raison: suggestionSite.data.libelle_raison,
                }
              : null
          }
          selecteur={(site, changer) => (
            <SiteSelector value={site} onChange={changer} />
          )}
        />

        {conduite && (
          <button
            type="button"
            role="checkbox"
            aria-checked={saisie.conducteur}
            onClick={() => setValue('conducteur', !saisie.conducteur)}
            className={cn(
              'flex min-h-11 w-full items-center justify-between rounded-[10px] border px-3.5 py-2.5 text-left transition-colors hover:border-border-strong',
              saisie.conducteur ? 'border-primary' : 'border-border',
            )}
          >
            <span className="flex items-center gap-2.5 text-sm font-medium">
              <Truck className="size-4 text-conducteur" aria-hidden="true" />
              Conducteur
            </span>
            <span
              aria-hidden="true"
              className={cn(
                'flex size-[18px] items-center justify-center rounded border',
                saisie.conducteur
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input bg-card',
              )}
            >
              {saisie.conducteur && <Check className="size-3" />}
            </span>
          </button>
        )}
        {conduite && saisie.conducteur && (
          <ChampsPermis naissance={naissance} />
        )}

        <DialogFooter>
          <Button
            type="submit"
            size="lg"
            isLoading={isSubmitting}
            disabled={isSubmitting}
          >
            {libelleBouton}
            <ArrowRight aria-hidden="true" />
          </Button>
        </DialogFooter>
      </form>
    </FormProvider>
  );
}

const CHAMPS_DE_L_API: Record<
  string,
  'telephone' | 'nom' | 'prenom' | 'naissance' | 'sexe' | 'tuteur'
> = {
  phone_number: 'telephone',
  last_name: 'nom',
  name: 'prenom',
  date_de_naissance: 'naissance',
  sex: 'sexe',
  guardian_phone_number: 'tuteur',
};
