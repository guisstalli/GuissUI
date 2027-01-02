'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Separator } from '@/components/ui/separator/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { SoleilToggle } from '@/components/ui/soleil-toggle/soleil-toggle';
import { ThemeToggle } from '@/components/ui/theme-toggle/theme-toggle';
import { useSoleilStore } from '@/stores/soleil-store';
import { cn } from '@/utils/cn';

export interface AppHeaderProps {
  title: string;
  /** Écrans qui mènent à celui-ci, du plus haut au plus proche. */
  fil?: ReadonlyArray<{ libelle: string; href: string }>;
  patientName?: string;
  /**
   * Information à droite du titre : date et nom. Masquée sur téléphone, où la
   * page doit donc la redire si elle compte.
   */
  info?: ReactNode;
  /** Boutons de la page, puis contexte : « Site du jour », « Données au… ». */
  actions?: ReactNode;
  /** Cloche de notifications, posée par `AppShell`. */
  notifications?: ReactNode;
  /**
   * Bouton « Plein soleil » : Ma journée et écrans d'examen seulement, là où
   * l'on travaille dehors.
   */
  soleil?: boolean;
  /** Bouton du thème ; le tableau de bord n'a que les notifications. */
  theme?: boolean;
}

export function Header({
  title,
  fil = [],
  patientName,
  info,
  actions,
  notifications,
  soleil = false,
  theme = true,
}: AppHeaderProps) {
  // Le mode est gardé sur l'appareil : tant qu'il est actif, son bouton reste
  // sur tous les écrans, sinon on ne pourrait plus en sortir.
  const soleilActif = useSoleilStore((s) => s.actif);

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />

      <div className="flex min-w-0 items-center gap-2">
        {fil.length > 0 && (
          <nav aria-label="Fil d’Ariane" className="hidden shrink-0 md:block">
            <ol className="flex items-center gap-2 text-sm text-muted-foreground">
              {fil.map(({ libelle, href }) => (
                <li key={href} className="flex items-center gap-2">
                  <Link
                    href={href}
                    className="rounded hover:text-foreground hover:underline"
                  >
                    {libelle}
                  </Link>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1
          className={cn(
            'truncate text-base font-semibold text-foreground',
            patientName && 'hidden shrink-0 sm:block',
          )}
        >
          {title}
        </h1>
        {patientName && (
          <>
            <span
              className="hidden text-muted-foreground sm:inline"
              aria-hidden="true"
            >
              /
            </span>
            <span className="truncate text-sm text-muted-foreground">
              {patientName}
            </span>
          </>
        )}
        {info && (
          <div className="ml-1 hidden min-w-0 truncate text-[13px] text-muted-foreground md:block">
            {info}
          </div>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        {actions}
        {(soleil || soleilActif) && <SoleilToggle />}
        {notifications}
        {theme && <ThemeToggle />}
      </div>
    </header>
  );
}
