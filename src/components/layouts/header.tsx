'use client';

import type { ReactNode } from 'react';

import { Separator } from '@/components/ui/separator/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { SoleilToggle } from '@/components/ui/soleil-toggle/soleil-toggle';
import { ThemeToggle } from '@/components/ui/theme-toggle/theme-toggle';
import { cn } from '@/utils/cn';

interface AppHeaderProps {
  title: string;
  patientName?: string;
  /** Slot for feature-level actions composed at the app/page level. */
  actions?: ReactNode;
}

export function Header({ title, patientName, actions }: AppHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />

      <div className="flex min-w-0 items-center gap-2">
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
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        {actions}
        <SoleilToggle className="size-9" />
        <ThemeToggle className="size-9" />
      </div>
    </header>
  );
}
