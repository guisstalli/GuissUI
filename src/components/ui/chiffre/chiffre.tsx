import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export type ChiffreTon = 'neutre' | 'normal' | 'surveiller' | 'anormal';

interface ChiffreProps {
  /** Valeur lue : nombre ou texte. Jamais un zéro de substitution. */
  valeur: number | string;
  /** Complément collé à la valeur (« sur 20 », « % »). */
  unite?: string;
  libelle: string;
  /** Ligne de contexte sous le libellé (périmètre, période). */
  sous?: string;
  /** L'état clinique ou opérationnel, seule couleur autorisée. */
  ton?: ChiffreTon;
  href?: string;
  /** « hero » : le chiffre principal de l'écran ; « marge » : chiffre en marge. */
  taille?: 'hero' | 'marge';
  className?: string;
  children?: ReactNode;
}

const TON_BORDURE: Record<ChiffreTon, string> = {
  neutre: 'border-l-border-strong',
  normal: 'border-l-success',
  surveiller: 'border-l-warning',
  anormal: 'border-l-danger',
};

const TON_VALEUR: Record<ChiffreTon, string> = {
  neutre: 'text-foreground',
  normal: 'text-foreground',
  surveiller: 'text-warning',
  anormal: 'text-danger',
};

/**
 * Un chiffre en marge : valeur serif d'abord, libellé dessous, filet à gauche.
 * Remplace la carte de statistique (icône, ombre, fond) du gabarit précédent.
 */
export function Chiffre({
  valeur,
  unite,
  libelle,
  sous,
  ton = 'neutre',
  href,
  taille = 'marge',
  className,
  children,
}: ChiffreProps) {
  const classes = cn(
    'flex flex-col gap-0.5 border-l-2 pl-3 no-underline',
    TON_BORDURE[ton],
    href &&
      'transition-colors hover:border-l-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    className,
  );

  const contenu = (
    <>
      <span
        className={cn(
          'font-serif font-semibold tabular-nums',
          taille === 'hero'
            ? 'text-5xl leading-none'
            : 'text-3xl leading-[34px]',
          TON_VALEUR[ton],
        )}
      >
        {valeur}
        {unite && (
          <small className="ml-1.5 font-sans text-sm font-medium text-muted-foreground">
            {unite}
          </small>
        )}
      </span>
      <span className="text-sm font-semibold text-foreground">{libelle}</span>
      {sous && <span className="text-xs text-muted-foreground">{sous}</span>}
      {children}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {contenu}
      </Link>
    );
  }
  return <div className={classes}>{contenu}</div>;
}
