'use client';

import { useId } from 'react';
import {
  type FieldError,
  get,
  useFormContext,
  useFormState,
  useWatch,
} from 'react-hook-form';

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  STADE_BASSE_VISION_LABELS,
  STADES_BASSE_VISION,
} from '../../types/schemas';

import { EchelleMonoyer } from './echelle-monoyer';

export const YEUX = [
  { cle: 'od', libelle: 'Œil droit (OD)' },
  { cle: 'og', libelle: 'Œil gauche (OG)' },
  { cle: 'odg', libelle: 'Les deux yeux (ODG)' },
] as const;

/** Ce que « 0 » veut dire pour cet œil : exigé, et jamais demandé autrement. */
function StadeBasseVision({ name }: { name: string }) {
  const form = useFormContext();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="mt-2">
          <FormLabel className="text-xs">Stade de basse vision</FormLabel>
          <Select
            onValueChange={(v) => field.onChange(v || null)}
            value={field.value ?? ''}
          >
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choisir…" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {STADES_BASSE_VISION.map((stade) => (
                <SelectItem key={stade} value={stade}>
                  {STADE_BASSE_VISION_LABELS[stade]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

interface AcuiteChampProps {
  /** Chemin de la mesure dans le formulaire. */
  name: string;
  /** Chemin du stade ; absent pour les deux yeux ensemble. */
  nameStade?: string;
  /** Champ qui reçoit la même mesure : son erreur s'affiche ici. */
  nameCopie?: string;
  oeil: string;
  groupe: string;
  /** Avis non bloquant sous l'échelle. */
  avis?: string | null;
  /** Suit chaque changement, pour une mesure enregistrée à deux endroits. */
  onPoser?: (valeur: number | null) => void;
}

/** Une acuité du formulaire, avec son stade quand elle vaut 0. */
export function AcuiteChamp({
  name,
  nameStade,
  nameCopie,
  oeil,
  groupe,
  avis,
  onPoser,
}: AcuiteChampProps) {
  const form = useFormContext();
  const idMessage = useId();
  const valeur = useWatch({ control: form.control, name });
  const { errors } = useFormState({ control: form.control });
  const erreurCopie = nameCopie
    ? (get(errors, nameCopie) as FieldError | undefined)
    : undefined;

  return (
    <div className="min-w-0">
      <FormField
        control={form.control}
        name={name}
        render={({ field, fieldState: { error = erreurCopie } }) => (
          <div>
            <EchelleMonoyer
              oeil={oeil}
              groupe={groupe}
              valeur={field.value}
              invalide={!!error}
              decritPar={idMessage}
              onChange={(v) => {
                field.onChange(v);
                onPoser?.(v);
                // Une ligne lue n'a pas de stade de basse vision.
                if (nameStade && v !== 0) form.setValue(nameStade, null);
              }}
            />
            <div id={idMessage} aria-live="polite">
              {error ? (
                <p
                  role="alert"
                  className="mt-1 text-xs font-medium text-danger"
                >
                  {error.message}
                </p>
              ) : (
                avis && (
                  <p className="mt-1 text-xs font-medium text-warning">
                    {avis}
                  </p>
                )
              )}
            </div>
          </div>
        )}
      />
      {nameStade && valeur === 0 && <StadeBasseVision name={nameStade} />}
    </div>
  );
}
