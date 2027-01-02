'use client';

import * as React from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const ecrire = (valeur: number | null | undefined): string =>
  typeof valeur === 'number' && !Number.isNaN(valeur)
    ? String(valeur).replace('.', ',')
    : '';

/** Nombre lu dans un texte en cours de frappe, `null` s'il n'y en a pas. */
export function lireNombre(texte: string): number | null {
  const propre = texte.replace(',', '.').replace('−', '-');
  return /\d/.test(propre) ? Number(propre) : null;
}

type ChampNombreProps = Omit<
  React.ComponentProps<'input'>,
  'value' | 'onChange' | 'type' | 'size'
> & {
  valeur: number | null | undefined;
  onChange: (valeur: number | null) => void;
  /** Écrite au bout du champ : mmHg, µm. */
  unite?: string;
  /** Une valeur négative est possible. */
  signe?: boolean;
  classeCadre?: string;
};

/**
 * Champ pour un nombre mesuré : virgule ou point, effaçable, vide si la mesure
 * n'a pas été faite. Un texte qui n'est pas un nombre ne peut pas y être tapé,
 * donc rien n'est écarté en silence. Un `type="number"` change la valeur à la
 * molette et refuse la virgule selon la langue du navigateur.
 */
export const ChampNombre = React.forwardRef<HTMLInputElement, ChampNombreProps>(
  (
    {
      valeur,
      onChange,
      onBlur,
      unite,
      signe = false,
      className,
      classeCadre,
      ...props
    },
    ref,
  ) => {
    const [texte, setTexte] = React.useState(() => ecrire(valeur));
    // La valeur a changé d'ailleurs (rechargement, autre bouton) : on la montre.
    const [vue, setVue] = React.useState(valeur);
    if (!Object.is(vue, valeur)) {
      setVue(valeur);
      if (lireNombre(texte) !== (valeur ?? null)) setTexte(ecrire(valeur));
    }
    const motif = signe ? /^[+−-]?\d*([.,]\d*)?$/ : /^\d*([.,]\d*)?$/;

    return (
      <div className={cn('relative', classeCadre)}>
        <Input
          {...props}
          ref={ref}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={texte}
          className={cn('tabular-nums', unite && 'pr-14', className)}
          onChange={(e) => {
            const saisi = e.target.value.replace(/[^\d.,+−-]/g, '');
            if (!motif.test(saisi)) return;
            setTexte(saisi);
            const lu = lireNombre(saisi);
            setVue(lu);
            onChange(lu);
          }}
          onBlur={(e) => {
            setTexte(ecrire(lireNombre(texte)));
            onBlur?.(e);
          }}
        />
        {unite && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground"
          >
            {unite}
          </span>
        )}
      </div>
    );
  },
);
ChampNombre.displayName = 'ChampNombre';
