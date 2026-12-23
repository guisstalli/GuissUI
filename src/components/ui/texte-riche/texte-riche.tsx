'use client';

import { useMemo, useSyncExternalStore } from 'react';

import { cn } from '@/lib/utils';

import { nettoyerTexteRiche } from './nettoyer-texte-riche';

interface TexteRicheProps {
  html: string;
  className?: string;
}

const neRienSuivre = () => () => {};

/** Texte venu de l'éditeur, nettoyé avant affichage. Rien n'est rendu côté serveur. */
export function TexteRiche({ html, className }: TexteRicheProps) {
  const dansLeNavigateur = useSyncExternalStore(
    neRienSuivre,
    () => true,
    () => false,
  );
  const propre = useMemo(
    () => (dansLeNavigateur ? nettoyerTexteRiche(html) : ''),
    [dansLeNavigateur, html],
  );
  if (!propre) return null;
  return (
    <div
      className={cn('texte-riche', className)}
      dangerouslySetInnerHTML={{ __html: propre }}
    />
  );
}
