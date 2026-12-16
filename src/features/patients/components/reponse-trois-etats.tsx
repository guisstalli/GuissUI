import type { KeyboardEvent } from 'react';

import { cn } from '@/lib/utils';

type ReponseTroisEtatsProps = {
  value: boolean | null;
  onChange: (value: boolean | null) => void;
  /** Nom accessible du groupe (la question posée). */
  ariaLabel?: string;
};

const OPTIONS: Array<{ label: string; value: boolean | null }> = [
  { label: 'Oui', value: true },
  { label: 'Non', value: false },
  { label: 'Non renseigné', value: null },
];

/**
 * Réponse oui / non / non renseigné, sans valeur cochée d'avance (C25,
 * Kamal 11/10) : un « non » prérempli ne se distingue pas d'un vrai « non ».
 */
export const ReponseTroisEtats = ({
  value,
  onChange,
  ariaLabel = 'Réponse',
}: ReponseTroisEtatsProps) => {
  // Navigation au clavier d'un groupe radio : une seule tabulation, flèches pour changer.
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const pas =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? -1
          : 0;
    if (pas === 0) return;
    e.preventDefault();
    const suivant = (index + pas + OPTIONS.length) % OPTIONS.length;
    onChange(OPTIONS[suivant].value);
    const boutons = e.currentTarget.parentElement?.querySelectorAll('button');
    boutons?.[suivant]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex gap-1 rounded-lg border p-1"
    >
      {OPTIONS.map((option, index) => {
        const actif = value === option.value;
        return (
          <button
            key={option.label}
            type="button"
            role="radio"
            aria-checked={actif}
            tabIndex={actif ? 0 : -1}
            onKeyDown={(e) => onKeyDown(e, index)}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              actif
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};
