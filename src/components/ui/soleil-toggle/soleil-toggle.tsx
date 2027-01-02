'use client';

import { Sun } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSoleilStore } from '@/stores/soleil-store';

interface SoleilToggleProps {
  className?: string;
}

/**
 * Mode « plein soleil » : papier blanc, encre noire, cibles à 44 px, pour lire
 * l'écran en extérieur (campagnes de terrain). Son nom est écrit, sauf sur
 * téléphone où l'en-tête n'a pas la place.
 */
export function SoleilToggle({ className }: SoleilToggleProps) {
  const actif = useSoleilStore((s) => s.actif);
  const toggle = useSoleilStore((s) => s.toggle);

  return (
    <Button
      type="button"
      variant="ghost"
      className={cn(actif && 'bg-accent', className)}
      aria-pressed={actif}
      onClick={toggle}
    >
      <Sun aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">Plein soleil</span>
    </Button>
  );
}
