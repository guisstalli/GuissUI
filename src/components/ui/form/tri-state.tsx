'use client';

import { useId } from 'react';

import { cn } from '@/lib/utils';

import { RadioGroup, RadioGroupItem } from './radio-group';

type TriStateValue = boolean | null | undefined;

interface TriStateProps {
  /** `true` = oui, `false` = non, `null`/`undefined` = non renseigné. */
  value: TriStateValue;
  onChange: (value: boolean | null) => void;
  /** Nom accessible du groupe (le libellé de la question). */
  'aria-label': string;
  disabled?: boolean;
  className?: string;
}

const OPTIONS = [
  { key: 'oui', label: 'Oui', value: true },
  { key: 'non', label: 'Non', value: false },
  { key: 'nr', label: 'Non renseigné', value: null },
] as const;

function toKey(value: TriStateValue): string {
  if (value === true) return 'oui';
  if (value === false) return 'non';
  return 'nr';
}

/**
 * Réponse à trois états : oui, non, non renseigné.
 *
 * « Non renseigné » est une réponse à part entière : l'opérateur n'a pas posé
 * la question, ce qui n'est pas « non ». Une case à cocher ne sait pas faire
 * la différence et enregistre `false` à la place de « on ne sait pas ».
 */
export function TriState({
  value,
  onChange,
  disabled,
  className,
  'aria-label': ariaLabel,
}: TriStateProps) {
  const id = useId();
  return (
    <RadioGroup
      aria-label={ariaLabel}
      value={toKey(value)}
      onValueChange={(key) =>
        onChange(OPTIONS.find((option) => option.key === key)?.value ?? null)
      }
      disabled={disabled}
      className={cn('flex flex-wrap gap-x-5 gap-y-2', className)}
    >
      {OPTIONS.map((option) => (
        <div key={option.key} className="flex items-center gap-2">
          <RadioGroupItem value={option.key} id={`${id}-${option.key}`} />
          <label
            htmlFor={`${id}-${option.key}`}
            className="cursor-pointer text-sm font-normal text-foreground"
          >
            {option.label}
          </label>
        </div>
      ))}
    </RadioGroup>
  );
}
