'use client';

import type { ReactNode } from 'react';

import { Separator } from '@/components/ui/separator/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { SoleilToggle } from '@/components/ui/soleil-toggle/soleil-toggle';
import { ThemeToggle } from '@/components/ui/theme-toggle/theme-toggle';

interface AppHeaderProps {
  title: string;
  patientName?: string;
  /** Ligne discrète à côté du titre (date, périmètre). */
  subtitle?: string;
  /** Slot for feature-level actions composed at the app/page level. */
  actions?: ReactNode;
}

export function Header({
  title,
  patientName,
  subtitle,
  actions,
}: AppHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />

      <div className="flex items-center gap-2">
        <h1 className="font-serif text-xl font-semibold text-foreground">
          {title}
        </h1>
        {patientName && (
          <>
            <span className="text-muted-foreground" aria-hidden="true">
              /
            </span>
            <span className="text-sm text-muted-foreground">{patientName}</span>
          </>
        )}
        {subtitle && (
          <span className="ml-2 hidden text-[13px] text-muted-foreground md:inline">
            {subtitle}
          </span>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        {actions}
        <SoleilToggle className="size-9 [@media(pointer:coarse)]:size-11" />
        <ThemeToggle className="size-9 [@media(pointer:coarse)]:size-11" />
      </div>
    </header>
  );
}
