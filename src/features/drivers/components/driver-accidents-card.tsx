'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import dayjs from 'dayjs';
import { Loader2, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Form,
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
  TriState,
} from '@/components/ui/form';

import { useUpdateDriverAccidents } from '../api/update-driver-accidents';
import {
  DOMMAGE_CORPOREL_LABELS,
  DOMMAGE_CORPOREL_VALUES,
  DOMMAGE_MATERIEL_LABELS,
  DOMMAGE_MATERIEL_VALUES,
  DriverAccidentsExamenSchema,
  DriverAccidentsInputSchema,
  type DriverAccidents,
  type DriverAccidentsInput,
} from '../types/accidents';

interface DriverAccidentsCardProps {
  driverId: number;
  accidents: DriverAccidents;
}

function triStateLabel(value: boolean | null | undefined): string {
  if (value === true) return 'Oui';
  if (value === false) return 'Non';
  return 'Non renseigné';
}

function Ligne({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium text-foreground">
        {children}
      </dd>
    </div>
  );
}

const NON_RENSEIGNE = (
  <span className="text-muted-foreground">Non renseigné</span>
);

function AccidentsReadOnly({ accidents }: { accidents: DriverAccidents }) {
  return (
    <dl className="space-y-3">
      <Ligne label="Nombre d'accidents">
        {accidents.nombre_accidents ?? NON_RENSEIGNE}
      </Ligne>
      <Ligne label="Date du dernier accident">
        {accidents.date_dernier_accident
          ? dayjs(accidents.date_dernier_accident).format('DD/MM/YYYY')
          : NON_RENSEIGNE}
      </Ligne>
      <Ligne label="Tranche horaire">
        {accidents.tranche_horaire || NON_RENSEIGNE}
      </Ligne>
      <Ligne label="Dommage corporel">
        {triStateLabel(accidents.corporel_dommage)}
        {accidents.corporel_dommage === true &&
          accidents.corporel_dommage_type &&
          ` — ${DOMMAGE_CORPOREL_LABELS[accidents.corporel_dommage_type] ?? accidents.corporel_dommage_type}`}
      </Ligne>
      <Ligne label="Dommage matériel">
        {triStateLabel(accidents.materiel_dommage)}
        {accidents.materiel_dommage === true &&
          accidents.materiel_dommage_type &&
          ` — ${DOMMAGE_MATERIEL_LABELS[accidents.materiel_dommage_type] ?? accidents.materiel_dommage_type}`}
      </Ligne>
      {accidents.accidents_confirmes_le && (
        <Ligne label="Confirmés à un examen le">
          {dayjs(accidents.accidents_confirmes_le).format('DD/MM/YYYY')}
        </Ligne>
      )}
    </dl>
  );
}

function toFormValues(accidents: DriverAccidents): DriverAccidentsInput {
  const corporel = DOMMAGE_CORPOREL_VALUES.find(
    (v) => v === accidents.corporel_dommage_type,
  );
  const materiel = DOMMAGE_MATERIEL_VALUES.find(
    (v) => v === accidents.materiel_dommage_type,
  );
  return {
    nombre_accidents: accidents.nombre_accidents ?? null,
    date_dernier_accident: accidents.date_dernier_accident ?? null,
    tranche_horaire: accidents.tranche_horaire || null,
    corporel_dommage: accidents.corporel_dommage ?? null,
    corporel_dommage_type: corporel ?? null,
    materiel_dommage: accidents.materiel_dommage ?? null,
    materiel_dommage_type: materiel ?? null,
  };
}

/** Le type d'un dommage ne se garde que si le dommage est « oui ». */
function sansTypeOrphelin(data: DriverAccidentsInput): DriverAccidentsInput {
  return {
    ...data,
    corporel_dommage_type:
      data.corporel_dommage === true ? data.corporel_dommage_type : null,
    materiel_dommage_type:
      data.materiel_dommage === true ? data.materiel_dommage_type : null,
  };
}

export function AccidentsEditForm({
  driverId,
  accidents,
  onDone,
  precisionsExigees = false,
}: DriverAccidentsCardProps & {
  onDone: (enregistre: boolean) => void;
  /** À l'examen, un dommage « Oui » exige sa durée d'ITT ou sa gravité. */
  precisionsExigees?: boolean;
}) {
  const form = useForm<DriverAccidentsInput>({
    resolver: zodResolver(
      precisionsExigees
        ? DriverAccidentsExamenSchema
        : DriverAccidentsInputSchema,
    ),
    defaultValues: toFormValues(accidents),
  });
  const { mutate, isPending } = useUpdateDriverAccidents({
    onSuccess: () => onDone(true),
  });

  const corporel = form.watch('corporel_dommage');
  const materiel = form.watch('materiel_dommage');

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((data) =>
          mutate({ driverId, data: sansTypeOrphelin(data) }),
        )}
        className="space-y-4"
        aria-label="Accidents du conducteur"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="nombre_accidents"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre d&apos;accidents</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value === '' ? null : Number(e.target.value),
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="date_dernier_accident"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date du dernier accident</FormLabel>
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
            name="tranche_horaire"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Tranche horaire</FormLabel>
                <FormControl>
                  <Input
                    value={field.value ?? ''}
                    placeholder="ex : 6h-22h"
                    onChange={(e) => field.onChange(e.target.value || null)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="corporel_dommage"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <span className="text-sm font-medium">Dommage corporel</span>
              <TriState
                aria-label="Dommage corporel"
                value={field.value}
                onChange={field.onChange}
              />
            </FormItem>
          )}
        />
        {corporel === true && (
          <FormField
            control={form.control}
            name="corporel_dommage_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Gravité du dommage corporel</FormLabel>
                <Select
                  value={field.value ?? ''}
                  onValueChange={(v) => field.onChange(v || null)}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner la durée d'ITT" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {DOMMAGE_CORPOREL_VALUES.map((v) => (
                      <SelectItem key={v} value={v}>
                        {DOMMAGE_CORPOREL_LABELS[v]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="materiel_dommage"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <span className="text-sm font-medium">Dommage matériel</span>
              <TriState
                aria-label="Dommage matériel"
                value={field.value}
                onChange={field.onChange}
              />
            </FormItem>
          )}
        />
        {materiel === true && (
          <FormField
            control={form.control}
            name="materiel_dommage_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Gravité du dommage matériel</FormLabel>
                <Select
                  value={field.value ?? ''}
                  onValueChange={(v) => field.onChange(v || null)}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner la gravité" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {DOMMAGE_MATERIEL_VALUES.map((v) => (
                      <SelectItem key={v} value={v}>
                        {DOMMAGE_MATERIEL_LABELS[v]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="ghost" onClick={() => onDone(false)}>
            Annuler
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-1.5 size-4 animate-spin" />}
            Enregistrer
          </Button>
        </div>
      </form>
    </Form>
  );
}

/**
 * Accidents du conducteur, sur sa fiche. C'est l'unique endroit où ils se
 * saisissent : chaque examen les rappelle et demande seulement de confirmer
 * que rien n'a changé.
 */
export function DriverAccidentsCard({
  driverId,
  accidents,
}: DriverAccidentsCardProps) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-foreground">Accidents</h3>
        {!editing && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setEditing(true)}
            aria-label="Modifier les accidents"
          >
            <Pencil className="mr-1.5 size-3.5" aria-hidden="true" />
            Modifier
          </Button>
        )}
      </div>
      <div className="rounded-lg border border-border bg-card p-4">
        {editing ? (
          <AccidentsEditForm
            driverId={driverId}
            accidents={accidents}
            onDone={() => setEditing(false)}
          />
        ) : (
          <AccidentsReadOnly accidents={accidents} />
        )}
      </div>
    </div>
  );
}
