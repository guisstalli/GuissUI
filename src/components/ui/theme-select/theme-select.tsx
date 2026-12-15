'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';
import { useSoleilStore } from '@/stores/soleil-store';

type Preference = 'system' | 'light' | 'dark';

const OPTIONS: ReadonlyArray<{
  valeur: Preference;
  libelle: string;
  icone: React.ComponentType<{ className?: string }>;
}> = [
  { valeur: 'system', libelle: 'Système', icone: Monitor },
  { valeur: 'light', libelle: 'Clair', icone: Sun },
  { valeur: 'dark', libelle: 'Sombre', icone: Moon },
];

/**
 * Choix du thème : suit le système par défaut. La préférence est gardée par
 * next-themes dans le localStorage de l'appareil (absent ou bloqué : le thème
 * suit alors le système, sans erreur). Le mode « plein soleil » reste
 * prioritaire sur le sombre ; une note le rappelle quand il est actif.
 */
export function ThemeSelect() {
  const [monte, setMonte] = useState(false);
  const { theme, setTheme } = useTheme();
  const soleil = useSoleilStore((s) => s.actif);

  useEffect(() => {
    setMonte(true);
  }, []);

  if (!monte) return null;

  const courant: Preference =
    theme === 'light' || theme === 'dark' ? theme : 'system';

  return (
    <div className="space-y-2">
      <div
        role="radiogroup"
        aria-label="Thème de l'application"
        className="inline-flex rounded-sm border border-border-strong"
      >
        {OPTIONS.map(({ valeur, libelle, icone: Icone }) => {
          const actif = courant === valeur;
          return (
            <button
              key={valeur}
              type="button"
              role="radio"
              aria-checked={actif}
              onClick={() => setTheme(valeur)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 text-sm font-medium first:rounded-l-sm last:rounded-r-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring',
                actif
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-foreground hover:bg-accent',
              )}
            >
              <Icone className="size-4" aria-hidden="true" />
              {libelle}
            </button>
          );
        })}
      </div>
      {soleil && (
        <p className="text-xs text-muted-foreground">
          Le mode plein soleil est actif : il prime sur le thème sombre.
        </p>
      )}
    </div>
  );
}
