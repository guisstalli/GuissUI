'use client';

import { Contrast } from 'lucide-react';

import { Button } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';
import { useSoleilStore } from '@/stores/soleil-store';

interface SoleilToggleProps {
  className?: string;
}

/**
 * Mode « plein soleil » : papier blanc, encre noire, cibles à 44 px, pour lire
 * l'écran en extérieur (campagnes de terrain).
 */
export function SoleilToggle({ className }: SoleilToggleProps) {
  const actif = useSoleilStore((s) => s.actif);
  const toggle = useSoleilStore((s) => s.toggle);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(actif && 'bg-accent', className)}
      aria-pressed={actif}
      aria-label="Mode plein soleil"
      title="Mode plein soleil"
      onClick={toggle}
    >
      <Contrast className="size-4" aria-hidden="true" />
    </Button>
  );
}
