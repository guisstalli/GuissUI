'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Save } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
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
  deces_cause: z.string().nullable().optional(),
  inactif_cause: z.string().nullable().optional(),
  km_parcourus: z.string().nullable().optional(),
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

// =============================================================================
// COMPONENT
// =============================================================================

interface DriverExperienceFormProps {
  examId: number;
}

export function DriverExperienceForm({ examId }: DriverExperienceFormProps) {
  const { data: existing } = useDriverExperience({ examId });
  const { mutate: upsert, isPending } = useUpsertDriverExperience();

  const form = useForm<DriverExperienceFormValues>({
    resolver: zodResolver(driverExperienceFormSchema),
    defaultValues: {
      date_visite: null,
      etat_conducteur: null,
      deces_cause: null,
      inactif_cause: null,
      km_parcourus: null,
    },
  });

  const { setValue } = form;
  const etatConducteur = form.watch('etat_conducteur');

  // Rechargée après CHAQUE enregistrement de l'examen : `reset` effaçait la
  // saisie en cours. Seuls les champs non modifiés suivent le serveur.
  const baseRef = useRef<Valeurs>(toFormValues({} as DriverExperience));
  useEffect(() => {
    if (!existing) return;
    const serveur = toFormValues(existing);
    const { aMettreAJour } = fusionnerBloc(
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

  const handleSubmit = form.handleSubmit((values) => {
    upsert(
      { examId, data: values },
      {
        onSuccess: () => {
          baseRef.current = { ...values };
        },
      },
    );
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Visit info header */}
        {existing && (
          <div className="bg-muted/40 rounded-md px-4 py-2 text-sm text-muted-foreground">
            Visite n°{existing.visit_number}
          </div>
        )}

        {/* Status & Date */}
        <section className="space-y-4">
          <div className="border-b border-border pb-2">
            <h3 className="text-sm font-semibold text-foreground">
              Statut du conducteur
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                      // (Les accidents ne sont plus saisis ici : voir la fiche conducteur.)
                      if (etat !== 'DCD') setValue('deces_cause', null);
                      if (etat !== 'INACTIF') setValue('inactif_cause', null);
                    }}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner..." />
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
          </div>

          {etatConducteur === 'DCD' && (
            <FormField
              control={form.control}
              name="deces_cause"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cause du décès</FormLabel>
                  <FormControl>
                    <Input
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(e.target.value || null)}
                      placeholder="Préciser la cause..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {etatConducteur === 'INACTIF' && (
            <FormField
              control={form.control}
              name="inactif_cause"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cause d&apos;inactivité</FormLabel>
                  <FormControl>
                    <Input
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(e.target.value || null)}
                      placeholder="Préciser la cause..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </section>

        {/* Driving info */}
        <section className="space-y-4">
          <div className="border-b border-border pb-2">
            <h3 className="text-sm font-semibold text-foreground">
              Informations de conduite
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="km_parcourus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Km parcourus</FormLabel>
                  <FormControl>
                    <Input
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(e.target.value || null)}
                      placeholder="ex: 50 000"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </section>

        {/* Accidents : portés par la fiche du conducteur, ici on confirme */}
        <AccidentsRecall examId={examId} />

        {/* Save */}
        <div className="flex justify-end border-t border-border pt-4">
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <Loader2 className="mr-1.5 size-4 animate-spin" />
            ) : (
              <Save className="mr-1.5 size-4" aria-hidden="true" />
            )}
            Sauvegarder
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
