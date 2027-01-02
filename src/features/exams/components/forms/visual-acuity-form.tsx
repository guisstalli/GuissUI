'use client';

import { type ReactNode, useId } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { FormField } from '@/components/ui/form';
import { QuestionOuiNon } from '@/components/ui/segments/question-oui-non';
import { cn } from '@/lib/utils';

import { avisAcuite } from '../../utils/avis-acuite';

import { AcuiteChamp, YEUX } from './acuite-champ';

const PARINAUD = [1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 14];

const CHAMPS_LUNETTES = [
  'avac_od',
  'avac_og',
  'avac_odg',
  'avac_od_stade',
  'avac_og_stade',
] as const;

interface VisualAcuityFormProps {
  namePrefix?: string;
}

function Groupe({ titre, children }: { titre: string; children: ReactNode }) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="space-y-2.5 border-t border-border pt-4"
    >
      <h3 id={id} className="text-base font-semibold text-foreground">
        {titre}
      </h3>
      <div className="grid items-start gap-4 md:grid-cols-3">{children}</div>
    </div>
  );
}

/** Parinaud d'un œil : toucher la pastille choisie la retire. */
function Parinaud({ name, oeil }: { name: string; oeil: string }) {
  const form = useFormContext();
  const id = useId();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="min-w-0 space-y-1.5">
          <span id={id} className="text-sm font-medium text-foreground">
            <span className="sr-only">Vision de près, </span>
            {oeil}
          </span>
          <div
            role="group"
            aria-labelledby={id}
            className="flex flex-wrap gap-1"
          >
            {PARINAUD.map((p) => {
              const choisi = field.value === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={choisi}
                  onClick={() => field.onChange(choisi ? null : p)}
                  className={cn(
                    'cible inline-flex h-[30px] min-w-10 items-center justify-center rounded-lg border px-1.5 text-sm font-semibold tabular-nums transition-colors focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50',
                    choisi
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-input bg-card text-foreground hover:bg-surface-muted',
                  )}
                >
                  P{String(p).replace('.', ',')}
                </button>
              );
            })}
          </div>
          {typeof field.value === 'number' &&
            !PARINAUD.includes(field.value) && (
              <p className="text-xs text-muted-foreground">
                Valeur enregistrée : P{String(field.value).replace('.', ',')}
              </p>
            )}
          {fieldState.error && (
            <p role="alert" className="text-xs font-medium text-danger">
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}

/**
 * Acuité visuelle, commune à l'adulte et à l'enfant : sans lunettes, avec ses
 * lunettes si la personne en porte, puis de près. L'acuité avec une nouvelle
 * correction se mesure à la réfraction.
 */
export function VisualAcuityForm({ namePrefix = '' }: VisualAcuityFormProps) {
  const form = useFormContext();
  const prefix = namePrefix ? `${namePrefix}.` : '';
  const valeurs = (useWatch({
    control: form.control,
    ...(namePrefix && { name: namePrefix }),
  }) ?? {}) as Record<string, unknown>;

  // Un examen ancien a des acuités avec lunettes sans la réponse : on les montre.
  const avecLunettes =
    valeurs.porte_lunettes === true ||
    YEUX.some(({ cle }) => typeof valeurs[`avac_${cle}`] === 'number');

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="text-lg font-semibold text-foreground">
          Acuité visuelle
        </h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span aria-hidden="true" className="text-sm font-semibold">
            Porte déjà des lunettes&nbsp;?
          </span>
          <FormField
            control={form.control}
            name={`${prefix}porte_lunettes`}
            render={({ field }) => (
              <QuestionOuiNon
                libelle="Porte déjà des lunettes ?"
                nonRenseigne
                valeur={field.value}
                onChange={(porte) => {
                  field.onChange(porte);
                  if (porte === true) return;
                  CHAMPS_LUNETTES.forEach((champ) =>
                    form.setValue(`${prefix}${champ}`, null),
                  );
                }}
              />
            )}
          />
        </div>
      </div>

      <Groupe titre="Sans lunettes">
        {YEUX.map(({ cle, libelle }) => (
          <AcuiteChamp
            key={cle}
            name={`${prefix}avsc_${cle}`}
            nameStade={cle === 'odg' ? undefined : `${prefix}avsc_${cle}_stade`}
            oeil={libelle}
            groupe="Sans lunettes"
            avis={avisAcuite(valeurs, 'avsc', cle)}
          />
        ))}
      </Groupe>

      {avecLunettes && (
        <Groupe titre="Avec ses lunettes actuelles">
          {YEUX.map(({ cle, libelle }) => (
            <AcuiteChamp
              key={cle}
              name={`${prefix}avac_${cle}`}
              nameStade={
                cle === 'odg' ? undefined : `${prefix}avac_${cle}_stade`
              }
              oeil={libelle}
              groupe="Avec ses lunettes actuelles"
              avis={avisAcuite(valeurs, 'avac', cle)}
            />
          ))}
        </Groupe>
      )}

      <Groupe titre="Vision de près (Parinaud)">
        {YEUX.map(({ cle, libelle }) => (
          <Parinaud
            key={cle}
            name={`${prefix}parinaud_${cle}`}
            oeil={libelle}
          />
        ))}
      </Groupe>
    </section>
  );
}
