import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

const TONS = {
  neutre: 'text-foreground',
  surveiller: 'text-warning',
  anormal: 'text-danger',
} as const;

interface ChiffreProps {
  /**
   * `undefined` quand le chiffre n'a pas pu être chargé : le bloc affiche
   * « — » et le dit aux lecteurs d'écran, jamais un zéro de substitution.
   */
  valeur: number | string | undefined;
  libelle: ReactNode;
  /** À droite de la valeur, en petit : « sur 20 », « mmHg ». */
  unite?: string;
  /** Sous le libellé : la période, le lieu, le périmètre. */
  sousTexte?: ReactNode;
  /** Couleur de la valeur ; le libellé doit dire pourquoi. */
  ton?: keyof typeof TONS;
  /** Le bloc entier devient un lien. */
  href?: string;
  /** Le bloc entier devient un bouton de filtre (avec `actif`). */
  onClick?: () => void;
  actif?: boolean;
  className?: string;
}

/** Grand chiffre sans icône, avec son libellé. */
export function Chiffre({
  valeur,
  libelle,
  unite,
  sousTexte,
  ton = 'neutre',
  href,
  onClick,
  actif = false,
  className,
}: ChiffreProps) {
  const contenu = (
    <>
      <span
        className={cn(
          'text-3xl font-bold tabular-nums leading-9 tracking-[-.01em]',
          TONS[valeur === undefined ? 'neutre' : ton],
        )}
      >
        {valeur === undefined ? (
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">indisponible</span>
          </>
        ) : (
          <>
            {valeur}
            {unite && (
              <small className="ml-1 text-sm font-medium tracking-normal text-muted-foreground">
                {' '}
                {unite}
              </small>
            )}
          </>
        )}
      </span>{' '}
      <span className="text-sm text-text-secondary underline-offset-[3px] group-hover/chiffre:underline">
        {libelle}
      </span>{' '}
      {sousTexte && (
        <span className="text-xs text-muted-foreground">{sousTexte}</span>
      )}
    </>
  );

  const classe = cn(
    'flex min-w-0 flex-col gap-0.5 rounded-xl border border-border bg-card px-5 py-4 text-left shadow-sm',
    (href || onClick) &&
      'group/chiffre transition-colors hover:border-border-strong',
    actif && 'border-primary ring-1 ring-primary',
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classe}>
        {contenu}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button
        type="button"
        aria-pressed={actif}
        onClick={onClick}
        className={classe}
      >
        {contenu}
      </button>
    );
  }
  return <div className={classe}>{contenu}</div>;
}
