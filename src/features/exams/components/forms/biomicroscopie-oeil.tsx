'use client';

import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { AlertTriangle, Eye } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@/components/ui/form';
import { cn } from '@/lib/utils';

import { SEGMENT_STATUS } from '../../types/schemas';

import { ChoixChamp } from './choix-champ';

const ETATS = {
  NORMAL: {
    libelle: 'Normal',
    badge: 'succes',
    pastille: 'bg-success',
    choisi:
      'data-[state=checked]:border-success data-[state=checked]:bg-success-subtle data-[state=checked]:text-success',
  },
  PRESENCE_LESION: {
    libelle: 'Présence de lésion',
    badge: 'alerte',
    pastille: 'bg-warning',
    choisi:
      'data-[state=checked]:border-warning data-[state=checked]:bg-warning-subtle data-[state=checked]:text-warning',
  },
  REMANIEMENT_TOTAL: {
    libelle: 'Remaniement total',
    badge: 'danger',
    pastille: 'bg-danger',
    choisi:
      'data-[state=checked]:border-danger data-[state=checked]:bg-danger-subtle data-[state=checked]:text-danger',
  },
} as const;

type Etat = (typeof SEGMENT_STATUS)[number];
type Valeurs = Record<string, unknown>;

export interface Structure {
  champ: string;
  libelle: string;
  options: readonly (readonly [valeur: string, libelle: string])[];
  /** Ce choix demande une précision, dans ce champ. */
  precision?: { si: string; champ: string };
}

/** Précision exigée par une réponse « Autre ». */
export function Precisez({ name, sujet }: { name: string; sujet: string }) {
  const form = useFormContext();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>
            <span className="sr-only">{sujet}, </span>
            Précisez{' '}
            <span aria-hidden="true" className="text-danger">
              *
            </span>
            <span className="sr-only"> obligatoire</span>
          </FormLabel>
          <FormControl>
            <Input
              {...field}
              value={field.value ?? ''}
              onChange={(e) => field.onChange(e.target.value || null)}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

interface BiomicroscopieOeilProps {
  /** Chemin du segment : « od.bp_sg_anterieur ». */
  namePrefix: string;
  eyeLabel: string;
  segment: string;
  structures: readonly Structure[];
  /** Autres champs que « Normal » vide, comme l'API. */
  autresDetails?: readonly string[];
  /** Suit le changement d'une structure. */
  onStructure?: (champ: string, valeur: string | null) => void;
  /** Mesure prise quel que soit l'état de l'œil. */
  mesure?: ReactNode;
  /** Détails propres à ce segment, après les structures. */
  children?: ReactNode;
  avis?: readonly (string | null)[];
}

/**
 * Un segment d'un œil : son état d'abord, sans choix d'avance, puis ses
 * structures s'il n'est pas normal. Toutes les structures sont facultatives.
 */
export function BiomicroscopieOeil({
  namePrefix,
  eyeLabel,
  segment,
  structures,
  autresDetails = [],
  onStructure,
  mesure,
  children,
  avis = [],
}: BiomicroscopieOeilProps) {
  const form = useFormContext();
  const id = useId();
  const valeurs = (useWatch({ control: form.control, name: namePrefix }) ??
    {}) as Valeurs;
  const etat = (valeurs.segment ?? null) as Etat | null;
  const details = [
    ...structures.flatMap(({ champ, precision }) =>
      precision ? [champ, precision.champ] : [champ],
    ),
    ...autresDetails,
  ];
  const aDesDetails = details.some((champ) => !!valeurs[champ]);
  // Un dossier ancien peut avoir des structures sans état : on les montre.
  const montrerDetails = etat ? etat !== 'NORMAL' : aDesDetails;

  const messages = avis.filter((message) => message !== null);

  return (
    <section
      aria-labelledby={id}
      className="min-w-0 space-y-3.5 rounded-xl border border-border bg-card p-4"
    >
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-info-subtle text-info"
        >
          <Eye className="size-4" />
        </span>
        <h3 id={id} className="min-w-0 flex-1 text-base font-semibold">
          {eyeLabel}
          <span className="block text-xs font-normal text-muted-foreground">
            {segment}
          </span>
        </h3>
        <Badge variant={etat ? ETATS[etat].badge : 'neutre'}>
          {etat ? ETATS[etat].libelle : 'À choisir'}
        </Badge>
      </div>

      <RadioGroupPrimitive.Root
        aria-labelledby={id}
        value={etat ?? ''}
        onValueChange={(choix) => {
          form.setValue(`${namePrefix}.segment`, choix);
          if (choix !== 'NORMAL') return;
          details.forEach((champ) =>
            form.setValue(`${namePrefix}.${champ}`, null),
          );
        }}
        className="grid gap-2 min-[420px]:grid-cols-2"
      >
        {SEGMENT_STATUS.map((valeur) => (
          <RadioGroupPrimitive.Item
            key={valeur}
            value={valeur}
            // Retoucher l'état choisi le retire : l'œil redevient non examiné.
            onClick={() =>
              etat === valeur && form.setValue(`${namePrefix}.segment`, null)
            }
            className={cn(
              'cible flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-left text-sm font-medium text-text-secondary transition-colors hover:border-border-strong disabled:cursor-not-allowed disabled:opacity-60',
              ETATS[valeur].choisi,
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-2 shrink-0 rounded-full',
                ETATS[valeur].pastille,
              )}
            />
            {ETATS[valeur].libelle}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>

      {etat && (
        <p className="text-xs text-muted-foreground [fieldset:disabled_&]:hidden">
          Touchez de nouveau l’état choisi pour le retirer.
        </p>
      )}

      {mesure}

      {montrerDetails && (
        <div className="space-y-3 border-t border-border pt-3.5">
          <h4 className="text-sm font-semibold text-foreground">Structures</h4>
          <div className="grid gap-3 min-[420px]:grid-cols-2">
            {structures.flatMap(({ champ, libelle, options, precision }) => [
              <ChoixChamp
                key={champ}
                name={`${namePrefix}.${champ}`}
                sujet={eyeLabel}
                libelle={libelle}
                options={options}
                onChoisir={(valeur) => {
                  if (precision && valeur !== precision.si) {
                    form.setValue(`${namePrefix}.${precision.champ}`, null);
                  }
                  onStructure?.(champ, valeur);
                }}
              />,
              precision && valeurs[champ] === precision.si && (
                <Precisez
                  key={precision.champ}
                  name={`${namePrefix}.${precision.champ}`}
                  sujet={`${eyeLabel}, ${libelle}`}
                />
              ),
            ])}
          </div>
          {children}
        </div>
      )}

      <div role="status" className="space-y-1 empty:hidden">
        {messages.map((message) => (
          <p
            key={message}
            className="flex items-center gap-1.5 text-xs font-medium text-warning"
          >
            <AlertTriangle aria-hidden="true" className="size-3.5 shrink-0" />
            {message}
          </p>
        ))}
      </div>
    </section>
  );
}
