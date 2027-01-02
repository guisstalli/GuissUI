'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import dayjs from 'dayjs';
import { Loader2 } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/form';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import {
  PiedEcran,
  type RetourSaisie,
  SAISIE_A_CORRIGER,
} from '@/components/ui/pied-ecran/pied-ecran';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

import {
  useDriverExperience,
  useUpsertDriverExperience,
  type DriverExperience,
} from '../../api/adult/driver-experience';
import {
  champsModifies,
  fusionnerBloc,
  type Valeurs,
} from '../../utils/fusion-saisie';
import { AccidentsRecall } from '../accidents-recall';

// =============================================================================
// CONSTANTS
// =============================================================================

const ETAT_CONDUCTEUR_OPTIONS = [
  { value: 'ACTIF', label: 'Actif' },
  { value: 'INACTIF', label: 'Inactif' },
  { value: 'DCD', label: 'Décédé' },
  { value: 'PERTE_VUE', label: 'Perdu de vue' },
] as const;

// =============================================================================
// SCHEMA
// =============================================================================

const driverExperienceFormSchema = z.object({
  date_visite: z.string().nullable().optional(),
  etat_conducteur: z.string().nullable().optional(),
  deces_cause: z.string().max(255).nullable().optional(),
  inactif_cause: z.string().max(255).nullable().optional(),
  km_parcourus: z.string().max(50).nullable().optional(),
});

type DriverExperienceFormValues = z.infer<typeof driverExperienceFormSchema>;

// =============================================================================
// HELPERS
// =============================================================================

function toFormValues(data: DriverExperience): DriverExperienceFormValues {
  return {
    date_visite: data.date_visite ?? null,
    etat_conducteur: data.etat_conducteur ?? null,
    deces_cause: data.deces_cause ?? null,
    inactif_cause: data.inactif_cause ?? null,
    km_parcourus: data.km_parcourus ?? null,
  };
}

const LIBELLES: Record<keyof DriverExperienceFormValues, string> = {
  km_parcourus: 'Km parcourus',
  date_visite: 'Date de visite',
  etat_conducteur: 'État du conducteur',
  deces_cause: 'Cause du décès',
  inactif_cause: "Cause d'inactivité",
};

/** La valeur d'un collègue, telle que l'écran l'aurait montrée. */
function direValeur(champ: string, valeur: unknown): string {
  if (!valeur) return 'vidé ailleurs';
  const texte =
    champ === 'date_visite'
      ? dayjs(String(valeur)).format('DD/MM/YYYY')
      : (ETAT_CONDUCTEUR_OPTIONS.find(({ value }) => value === valeur)?.label ??
        String(valeur));
  return `« ${texte} » enregistré ailleurs`;
}

// =============================================================================
// COMPONENT
// =============================================================================

interface DriverExperienceFormProps {
  examId: number;
  /** Jour de l'examen : proposé comme date de visite sur une fiche vierge. */
  dateExamen?: string;
  /** Rappel du permis, lu dans la fiche du conducteur. */
  permis?: ReactNode;
  /** Formulaire des accidents de la fiche, ouvert à la demande. */
  saisieAccidents?: (options: {
    onDone: (enregistre: boolean) => void;
  }) => ReactNode;
  lectureSeule?: boolean;
  suite: { libelle: string; onContinuer: (retour?: RetourSaisie) => void };
}

const CAUSES: Record<
  string,
  { champ: 'deces_cause' | 'inactif_cause'; libelle: string }
> = {
  DCD: { champ: 'deces_cause', libelle: 'Cause du décès' },
  INACTIF: { champ: 'inactif_cause', libelle: "Cause d'inactivité" },
};

export function DriverExperienceForm({
  examId,
  dateExamen,
  permis,
  saisieAccidents,
  lectureSeule = false,
  suite,
}: DriverExperienceFormProps) {
  const {
    data: existing,
    isLoading,
    isError,
    refetch,
  } = useDriverExperience({ examId });
  const { mutateAsync: upsert, isPending } = useUpsertDriverExperience();
  const [retour, setRetour] = useState<RetourSaisie | null>(null);
  const [accidentsOuverts, setAccidentsOuverts] = useState(false);
  /** Champs changés ici ET par quelqu'un d'autre depuis l'ouverture. */
  const [conflits, setConflits] = useState<string[]>([]);

  // Proposée, pas encore enregistrée : elle ne compte pas comme une saisie.
  const vierge = toFormValues({
    date_visite:
      dateExamen && !lectureSeule
        ? dayjs(dateExamen).format('YYYY-MM-DD')
        : null,
  } as DriverExperience);
  const form = useForm<DriverExperienceFormValues>({
    resolver: zodResolver(driverExperienceFormSchema),
    defaultValues: vierge,
  });

  const { setValue } = form;
  const etatConducteur = form.watch('etat_conducteur');
  const cause = CAUSES[etatConducteur ?? ''];

  // Rechargée après CHAQUE enregistrement de l'examen : `reset` effaçait la
  // saisie en cours. Seuls les champs non modifiés suivent le serveur.
  const baseRef = useRef<Valeurs>(vierge);
  useEffect(() => {
    if (!existing) return;
    const serveur = toFormValues(existing);
    const { aMettreAJour, enConflit } = fusionnerBloc(
      baseRef.current,
      form.getValues(),
      serveur,
    );
    Object.entries(aMettreAJour).forEach(([champ, valeur]) =>
      setValue(
        champ as keyof DriverExperienceFormValues,
        valeur as string | null,
      ),
    );
    baseRef.current = serveur;
    if (enConflit.length > 0) {
      setConflits(
        enConflit.map(
          (champ) =>
            `${LIBELLES[champ as keyof typeof LIBELLES]} : ${direValeur(champ, (serveur as Valeurs)[champ])}`,
        ),
      );
    }
  }, [existing, form, setValue]);

  useEffect(
    () =>
      useGardeNavigationStore
        .getState()
        .surveiller(
          () => champsModifies(baseRef.current, form.getValues()).length > 0,
        ),
    [form],
  );

  const enregistrer = form.handleSubmit(
    async (values) => {
      if (accidentsOuverts) {
        setRetour({
          ton: 'erreur',
          texte: 'Enregistrez ou annulez d’abord les accidents.',
        });
        return;
      }
      try {
        // L'API n'a pas de version pour cette fiche : on la relit avant
        // d'écrire, et seuls les champs changés ici partent.
        const avant = baseRef.current;
        const relue = await refetch();
        if (relue.isError) throw relue.error;
        const fiche = relue.data ?? null;
        const serveur = fiche && toFormValues(fiche);
        if (
          serveur &&
          fusionnerBloc(avant, values, serveur).enConflit.length > 0
        ) {
          setRetour({
            ton: 'erreur',
            texte:
              "Modifiée ailleurs entre-temps : rien n'a été enregistré. Vérifiez, puis enregistrez de nouveau.",
          });
          return;
        }
        const changes = new Set(
          serveur
            ? champsModifies(avant, values).filter((champ) =>
                champsModifies(serveur, values).includes(champ),
              )
            : Object.keys(values),
        );
        // L'API refuse un état `null` : sans réponse, on ne l'envoie pas.
        if (!values.etat_conducteur) changes.delete('etat_conducteur');
        if (changes.size > 0) {
          const data = Object.fromEntries(
            Object.entries(values).filter(([champ]) => changes.has(champ)),
          );
          await upsert({ examId, data });
          baseRef.current = { ...baseRef.current, ...data };
        }
      } catch {
        setRetour({ ton: 'erreur', texte: "Rien n'a été enregistré." });
        return;
      }
      setConflits([]);
      const bilan: RetourSaisie = { ton: 'succes', texte: 'Enregistré' };
      setRetour(bilan);
      suite.onContinuer(bilan);
    },
    () => setRetour(SAISIE_A_CORRIGER),
  );

  if (isLoading) {
    return (
      <div role="status" className="flex h-40 items-center justify-center">
        <Loader2
          className="size-6 text-muted-foreground motion-safe:animate-spin"
          aria-hidden="true"
        />
        <span className="sr-only">Chargement de la fiche de conduite…</span>
      </div>
    );
  }

  // Un formulaire vierge, ici, effacerait la fiche existante à l'enregistrement.
  if (isError) {
    return (
      <Bandeau
        ton="anormal"
        className="m-4 sm:m-6"
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Réessayer
          </Button>
        }
      >
        La fiche de conduite n&apos;a pas pu être chargée.
      </Bandeau>
    );
  }

  return (
    <FormProvider {...form}>
      <div className="space-y-4 p-4 sm:p-6">
        {permis}

        {conflits.length > 0 && (
          <Bandeau>
            {conflits.join(' · ')}. Votre saisie remplacera cette valeur.
          </Bandeau>
        )}

        <fieldset disabled={lectureSeule} className="min-w-0 space-y-3">
          <LibelleSection>Habitudes de conduite</LibelleSection>
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
            <FormField
              control={form.control}
              name="km_parcourus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Km parcourus</FormLabel>
                  <FormControl>
                    <Input
                      value={field.value ?? ''}
                      maxLength={50}
                      onChange={(e) => field.onChange(e.target.value || null)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="date_visite"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date de visite</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(e.target.value || null)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="etat_conducteur"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>État du conducteur</FormLabel>
                  <Select
                    value={field.value ?? ''}
                    onValueChange={(v) => {
                      const etat = v || null;
                      field.onChange(etat);
                      // Le champ masqué reste dans le formulaire, et
                      // `handleSubmit` soumet TOUTES les valeurs : sans ce
                      // nettoyage, une cause de décès saisie puis abandonnée
                      // partait en base pour un conducteur vivant.
                      if (etat !== 'DCD') setValue('deces_cause', null);
                      if (etat !== 'INACTIF') setValue('inactif_cause', null);
                    }}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir…" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ETAT_CONDUCTEUR_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {cause && (
              <FormField
                key={cause.champ}
                control={form.control}
                name={cause.champ}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{cause.libelle}</FormLabel>
                    <FormControl>
                      <Input
                        value={field.value ?? ''}
                        maxLength={255}
                        onChange={(e) => field.onChange(e.target.value || null)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </div>
        </fieldset>

        <AccidentsRecall
          examId={examId}
          lectureSeule={lectureSeule}
          saisie={saisieAccidents}
          ouverte={accidentsOuverts}
          onOuvrir={(ouverte) => {
            setRetour(null);
            setAccidentsOuverts(ouverte);
          }}
        />
      </div>

      {!lectureSeule && (
        <PiedEcran
          libelle={suite.libelle}
          onContinuer={enregistrer}
          enCours={isPending}
          retour={retour}
        />
      )}
    </FormProvider>
  );
}
