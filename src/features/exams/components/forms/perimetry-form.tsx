'use client';

import { Target } from 'lucide-react';
import { useId } from 'react';
import { get, useFormContext, useFormState, useWatch } from 'react-hook-form';

import { Checkbox, FormField, FormItem } from '@/components/ui/form';
import { PBO_VALUES } from '@/features/exams/types/schemas';
import { cn } from '@/lib/utils';

import { champVisuelRenseigne } from '../../utils/examens-complementaires';

import { CarteExamen } from './carte-examen';
import { MesureChamp } from './mesure-champ';

interface PerimetryFormProps {
  namePrefix?: string;
  /** Un déficit de champ compte pour l'aptitude à conduire. */
  conducteur?: boolean;
  lectureSeule?: boolean;
}

type Constat = (typeof PBO_VALUES)[number];

const CONSTATS: Record<Constat, string> = {
  NORMAL: 'Normal',
  SCOTOME_CENTRAL: 'Scotome central',
  SCOTOME_PERIPHERIQUE: 'Scotome périphérique',
  AMPUTATION: 'Amputation',
};

const LIMITES = [
  ['limite_superieure', 'Supérieure (°)'],
  ['limite_inferieure', 'Inférieure (°)'],
  ['limite_temporale_droit', 'Temporale droite (°)'],
  ['limite_temporale_gauche', 'Temporale gauche (°)'],
  ['etendue_horizontal', 'Étendue horizontale (°)'],
  // Un DÉFICIT (Pre, 11-13/10) : 0 est un champ complet.
  ['score_esternmen', 'Esterman : % de champ déficitaire'],
] as const;

/** Au-dessus, le champ est déficitaire pour conduire (Pre, 11-13/10). */
const SEUIL_ESTERMAN = 13;

/** Champ visuel binoculaire : constats, limites et Esterman, tous facultatifs. */
export function PerimetryForm({
  namePrefix = '',
  conducteur = false,
  lectureSeule,
}: PerimetryFormProps) {
  const form = useFormContext();
  const id = useId();
  const prefix = namePrefix ? `${namePrefix}.` : '';
  const valeurs = (useWatch({
    control: form.control,
    ...(namePrefix && { name: namePrefix }),
  }) ?? {}) as Record<string, unknown>;
  const { errors } = useFormState({ control: form.control });

  return (
    <CarteExamen
      titre="Champ visuel binoculaire"
      icone={Target}
      classeIcone="bg-adulte-subtle text-adulte"
      renseigne={champVisuelRenseigne(valeurs)}
      enErreur={LIMITES.some(([champ]) => !!get(errors, prefix + champ))}
      lectureSeule={lectureSeule}
    >
      <h4 id={`${id}-constats`} className="text-sm font-semibold">
        Constats
      </h4>
      <FormField
        control={form.control}
        name={`${prefix}pbo`}
        render={({ field }) => {
          const constats = (field.value ?? []) as Constat[];
          return (
            <FormItem>
              <div
                role="group"
                aria-labelledby={`${id}-constats`}
                className="grid gap-2 min-[420px]:grid-cols-2 lg:grid-cols-4"
              >
                {PBO_VALUES.map((constat) => {
                  const coche = constats.includes(constat);
                  return (
                    <label
                      key={constat}
                      className={cn(
                        'cible flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors',
                        coche
                          ? 'border-info bg-info-subtle'
                          : 'border-border bg-card hover:border-border-strong',
                      )}
                    >
                      <Checkbox
                        checked={coche}
                        onCheckedChange={(c) =>
                          field.onChange(
                            c === true
                              ? [...constats, constat]
                              : constats.filter((v) => v !== constat),
                          )
                        }
                      />
                      {CONSTATS[constat]}
                    </label>
                  );
                })}
              </div>
            </FormItem>
          );
        }}
      />

      <h4 className="pt-1 text-sm font-semibold">Limites</h4>
      <div className="grid items-start gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {LIMITES.map(([champ, libelle]) => (
          <MesureChamp
            key={champ}
            name={prefix + champ}
            nom={libelle}
            libelle={libelle}
            avis={
              conducteur &&
              champ === 'score_esternmen' &&
              (valeurs[champ] as number) > SEUIL_ESTERMAN
                ? `Plus de ${SEUIL_ESTERMAN} % de champ déficitaire : à signaler dans la conclusion.`
                : null
            }
          />
        ))}
      </div>
    </CarteExamen>
  );
}
