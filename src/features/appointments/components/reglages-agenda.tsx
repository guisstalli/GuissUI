'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import {
  Controller,
  type FieldPath,
  FormProvider,
  useForm,
  useFormContext,
} from 'react-hook-form';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import {
  CarteReglage,
  classeLectureSeule,
} from '@/components/ui/carte-reglage/carte-reglage';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';
import { Skeleton } from '@/components/ui/skeleton';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';
import { cn } from '@/lib/utils';
import { enMajuscule } from '@/utils/dates-fr';

import { useRdvConfig } from '../api/get-config';
import { useRappels, useUpdateRappels } from '../api/rappels';
import { useUpdateRdvConfig } from '../api/update-config';
import {
  CANAUX_RAPPEL,
  ReglagesAgendaSchema,
  type ReglagesAgendaValides,
  type SaisieReglagesAgenda,
} from '../types/reglages-agenda';
import { versRappels, versSaisie } from '../utils/saisie-reglages';
import { JOURS_OUVRABLES } from '../utils/semaine';

import { JoursFermes } from './jours-fermes';

type Champ = {
  nom: FieldPath<SaisieReglagesAgenda>;
  libelle: string;
  heure?: boolean;
};

const HORAIRES: Champ[] = [
  {
    nom: 'config.slot_duration',
    libelle: "Durée d'un rendez-vous (minutes)",
  },
  {
    nom: 'config.heure_debut',
    libelle: "Heure d'ouverture",
    heure: true,
  },
  { nom: 'config.heure_fin', libelle: 'Heure de fermeture', heure: true },
];

const PLUS: Champ[] = [
  { nom: 'config.capacite_par_slot', libelle: 'Patients à la même heure' },
  {
    nom: 'config.buffer_inter_slots',
    libelle: 'Pause entre deux rendez-vous (minutes)',
  },
  {
    nom: 'config.buffer_avance_heures',
    libelle: 'Réserver au moins … heures avant',
  },
  {
    // L'API lit 0 comme « sans limite », et non « aucun report ».
    nom: 'config.reschedule_limit',
    libelle: 'Reports permis par rendez-vous (0 = sans limite)',
  },
  {
    nom: 'config.reschedule_token_ttl_minutes',
    libelle: 'Délai pour utiliser le lien de report (minutes)',
  },
  {
    nom: 'config.max_rdv_par_jour',
    libelle: 'Rendez-vous par jour, au plus (0 = sans limite)',
  },
];

/** Horaires, jours, fermetures et rappels des rendez-vous. */
export function ReglagesAgenda() {
  // `config.manage` suit l'accès administration, que l'API exige pour écrire.
  const modifiable = useHasCapability(CAPABILITY.CONFIG_MANAGE);
  const config = useRdvConfig();
  const rappels = useRappels();

  if (config.isPending || rappels.isPending) {
    return (
      <div role="status" className="grid gap-5 lg:grid-cols-2">
        <span className="sr-only">Chargement des réglages</span>
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }
  if (!config.data || !rappels.data) {
    return (
      <Bandeau
        ton="anormal"
        action={
          <Button
            variant="outline"
            onClick={() => {
              void config.refetch();
              void rappels.refetch();
            }}
          >
            Réessayer
          </Button>
        }
      >
        Les réglages de l&apos;agenda n&apos;ont pas pu être chargés.
      </Bandeau>
    );
  }
  return (
    <Formulaire
      initiales={versSaisie(config.data, rappels.data)}
      modifiable={modifiable}
    />
  );
}

function Formulaire({
  initiales,
  modifiable,
}: {
  initiales: SaisieReglagesAgenda;
  modifiable: boolean;
}) {
  const { addNotification } = useNotifications();
  const [plus, setPlus] = useState(false);
  const form = useForm<SaisieReglagesAgenda, unknown, ReglagesAgendaValides>({
    resolver: zodResolver(ReglagesAgendaSchema),
    defaultValues: initiales,
  });
  const { dirtyFields, errors, isSubmitting } = form.formState;
  const config = useUpdateRdvConfig();
  const rappels = useUpdateRappels();

  const enregistrer = form.handleSubmit(
    async (valeurs) => {
      try {
        // Seul ce qui a changé part : les rappels se règlent aussi ailleurs.
        if (dirtyFields.config) await config.mutateAsync(valeurs.config);
        if (dirtyFields.rappels) {
          await rappels.mutateAsync(versRappels(valeurs.rappels));
        }
      } catch {
        return; // Le client d'API a déjà dit pourquoi ; la saisie reste.
      }
      form.reset(form.getValues());
      addNotification({ type: 'success', title: 'Enregistré' });
    },
    (fautes) => {
      // Une valeur refusée ne doit pas rester cachée dans la partie repliée.
      const champs = fautes.config ?? {};
      if (PLUS.some(({ nom }) => nom.replace('config.', '') in champs)) {
        setPlus(true);
      }
    },
  );

  return (
    <FormProvider {...form}>
      {/* Pas de <form> : Entrée dans « Jours fermés », qui part tout de suite,
          enregistrerait aussi tout le reste. */}
      <div className="flex flex-col gap-5">
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <CarteReglage
            titre="Horaires"
            sousTitre="Ouverture du cabinet et durée des rendez-vous"
          >
            <Champs champs={HORAIRES} modifiable={modifiable} />
          </CarteReglage>
          <JoursOuverts modifiable={modifiable} />
          <JoursFermes modifiable={modifiable} />
          <RappelsPatients modifiable={modifiable} />
          <section className="rounded-xl border border-border bg-card shadow-sm lg:col-span-2">
            <h2>
              <button
                type="button"
                aria-expanded={plus}
                aria-controls="plus-de-reglages"
                onClick={() => setPlus(!plus)}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left sm:px-5"
              >
                <ChevronRight
                  aria-hidden="true"
                  className={cn(
                    'size-4 shrink-0 text-muted-foreground transition-transform',
                    plus && 'rotate-90',
                  )}
                />
                <span>
                  <span className="block text-base font-semibold">
                    Plus de réglages
                  </span>
                  <span className="block text-[13px] text-muted-foreground">
                    Places, pause, délai de réservation, reports, limite par
                    jour
                  </span>
                </span>
              </button>
            </h2>
            <div
              id="plus-de-reglages"
              hidden={!plus}
              className="px-4 pb-4 sm:px-5"
            >
              <Champs champs={PLUS} modifiable={modifiable} />
            </div>
          </section>
        </div>
        {modifiable && (
          <div className="flex flex-wrap items-center justify-end gap-3">
            {Object.keys(errors).length > 0 && (
              <span role="alert" className="text-[13px] text-danger">
                Corrigez les valeurs en rouge.
              </span>
            )}
            <Button
              isLoading={isSubmitting}
              disabled={isSubmitting}
              onClick={() => void enregistrer()}
            >
              Enregistrer
            </Button>
          </div>
        )}
      </div>
    </FormProvider>
  );
}

function Champs({
  champs,
  modifiable,
}: {
  champs: Champ[];
  modifiable: boolean;
}) {
  const { control } = useFormContext<SaisieReglagesAgenda>();
  return (
    <fieldset
      disabled={!modifiable}
      className={cn(
        'grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3',
        !modifiable && classeLectureSeule,
      )}
    >
      {champs.map(({ nom, libelle, heure }) => (
        <Controller
          key={nom}
          control={control}
          name={nom}
          render={({ field, fieldState }) => (
            <ChampSaisie
              libelle={libelle}
              valeur={String(field.value ?? '')}
              onChange={field.onChange}
              onBlur={field.onBlur}
              erreur={fieldState.error?.message}
              rendre={(attributs) => (
                <Input
                  {...attributs}
                  ref={field.ref}
                  type={heure ? 'time' : 'text'}
                  inputMode={heure ? undefined : 'numeric'}
                  value={String(field.value ?? '')}
                  onChange={(e) => field.onChange(e.target.value)}
                  onBlur={field.onBlur}
                />
              )}
            />
          )}
        />
      ))}
    </fieldset>
  );
}

function JoursOuverts({ modifiable }: { modifiable: boolean }) {
  const { control, formState, clearErrors } =
    useFormContext<SaisieReglagesAgenda>();
  const erreur = formState.errors.config?.lundi?.message;
  return (
    <CarteReglage
      titre="Jours d'ouverture"
      sousTitre={
        modifiable
          ? "Cliquez sur un jour pour l'ouvrir ou le fermer"
          : 'Jours où les rendez-vous sont possibles'
      }
    >
      <div role="group" aria-label="Jours d'ouverture">
        <div className="flex flex-wrap gap-2">
          {JOURS_OUVRABLES.map((jour) => (
            <Controller
              key={jour}
              control={control}
              name={`config.${jour}`}
              render={({ field }) => (
                <button
                  type="button"
                  aria-pressed={field.value}
                  disabled={!modifiable}
                  onClick={() => {
                    field.onChange(!field.value);
                    clearErrors('config.lundi');
                  }}
                  className={cn(
                    'cible min-w-[72px] rounded-lg border px-2.5 py-1.5 text-center text-sm font-semibold transition-colors',
                    field.value
                      ? 'border-success bg-success-subtle text-success'
                      : 'border-border-strong bg-card text-text-secondary',
                  )}
                >
                  <span aria-hidden="true">
                    {enMajuscule(jour).slice(0, 3)}
                  </span>
                  <span className="sr-only">{enMajuscule(jour)}</span>{' '}
                  <span className="block text-xs font-medium">
                    {field.value ? 'Ouvert' : 'Fermé'}
                  </span>
                </button>
              )}
            />
          ))}
        </div>
        {erreur && (
          <p role="alert" className="mt-2 text-xs text-danger">
            {erreur}
          </p>
        )}
      </div>
    </CarteReglage>
  );
}

function RappelsPatients({ modifiable }: { modifiable: boolean }) {
  const { control, watch } = useFormContext<SaisieReglagesAgenda>();
  const veille = watch('rappels.rappel_j1_actif');
  return (
    <CarteReglage
      titre="Rappels aux patients"
      sousTitre="Pour les patients qui ont demandé un rappel"
    >
      <fieldset
        disabled={!modifiable}
        className={cn('flex flex-col gap-3', !modifiable && classeLectureSeule)}
      >
        <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
          <CaseRappel
            nom="rappels.rappel_j1_actif"
            libelle="La veille du rendez-vous"
          />
          {veille && (
            <Controller
              control={control}
              name="rappels.rappel_j1_heure"
              render={({ field, fieldState }) => (
                <div className="w-36">
                  <ChampSaisie
                    libelle="Heure d'envoi, la veille"
                    valeur={field.value}
                    onChange={field.onChange}
                    erreur={fieldState.error?.message}
                    rendre={(attributs) => (
                      <Input
                        {...attributs}
                        ref={field.ref}
                        type="time"
                        value={field.value}
                        onChange={(e) => field.onChange(e.target.value)}
                        onBlur={field.onBlur}
                      />
                    )}
                  />
                </div>
              )}
            />
          )}
        </div>
        <CaseRappel
          nom="rappels.rappel_h2_actif"
          libelle="2 heures avant le rendez-vous"
        />
        <Controller
          control={control}
          name="rappels.canal"
          render={({ field }) => (
            <div className="max-w-xs">
              <ChampSaisie
                libelle="Envoyé par"
                valeur={field.value}
                onChange={(valeur) => {
                  if (valeur) field.onChange(valeur);
                }}
                options={CANAUX_RAPPEL}
              />
            </div>
          )}
        />
      </fieldset>
    </CarteReglage>
  );
}

function CaseRappel({
  nom,
  libelle,
}: {
  nom: 'rappels.rappel_j1_actif' | 'rappels.rappel_h2_actif';
  libelle: string;
}) {
  const { control } = useFormContext<SaisieReglagesAgenda>();
  return (
    <Controller
      control={control}
      name={nom}
      render={({ field }) => (
        <label
          htmlFor={nom}
          className="cible flex w-fit items-center gap-2 text-sm font-medium"
        >
          <Checkbox
            id={nom}
            checked={field.value}
            onCheckedChange={(coche) => field.onChange(coche === true)}
          />
          {libelle}
        </label>
      )}
    />
  );
}
