'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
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
  DriverAccidentsInputSchema,
  type DriverAccidents,
  type DriverAccidentsInput,
} from '../types/accidents';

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
    corporel_dommage: accidents.corporel_dommage ?? null,
    corporel_dommage_type: corporel ?? null,
    materiel_dommage: accidents.materiel_dommage ?? null,
    materiel_dommage_type: materiel ?? null,
  };
}

/**
 * Seules les réponses changées partent : une correction faite entre-temps par
 * un collègue n'est pas écrasée. Le type d'un dommage ne se garde que si le
 * dommage est « oui ».
 */
function aEnvoyer(
  data: DriverAccidentsInput,
  avant: DriverAccidentsInput,
): Partial<DriverAccidentsInput> {
  const apres: DriverAccidentsInput = {
    ...data,
    corporel_dommage_type:
      data.corporel_dommage === true ? data.corporel_dommage_type : null,
    materiel_dommage_type:
      data.materiel_dommage === true ? data.materiel_dommage_type : null,
  };
  return Object.fromEntries(
    Object.entries(apres).filter(
      ([champ, valeur]) =>
        avant[champ as keyof DriverAccidentsInput] !== valeur,
    ),
  );
}

/** Accidents de la fiche, corrigés à l'examen. */
export function AccidentsEditForm({
  driverId,
  accidents,
  onDone,
}: {
  driverId: number;
  accidents: DriverAccidents;
  onDone: (enregistre: boolean) => void;
}) {
  // Point de départ de la saisie : une relecture de la fiche ne le change pas.
  const [avant] = useState(() => toFormValues(accidents));
  const form = useForm<DriverAccidentsInput>({
    resolver: zodResolver(DriverAccidentsInputSchema),
    defaultValues: avant,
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
          mutate({ driverId, data: aEnvoyer(data, avant) }),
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
