import type { ComponentType, ReactNode } from 'react';

import { cn } from '@/lib/utils';

const TONS = {
  alerte: 'border-l-warning bg-warning-subtle text-warning',
  anormal: 'border-l-danger bg-danger-subtle text-danger',
  info: 'border-l-info bg-info-subtle text-info',
} as const;

interface BandeauProps {
  children: ReactNode;
  /** `anormal` interrompt le lecteur d'écran ; les autres sont dits à leur tour. */
  ton?: keyof typeof TONS;
  icone?: ComponentType<{ className?: string }>;
  /** Bouton ou lien, à droite du texte. */
  action?: ReactNode;
  className?: string;
}

/** Message qui reste en haut d'un bloc : alerte, chiffres indisponibles… */
export function Bandeau({
  children,
  ton = 'alerte',
  icone: Icone,
  action,
  className,
}: BandeauProps) {
  return (
    <div
      role={ton === 'anormal' ? 'alert' : 'status'}
      className={cn(
        'flex flex-wrap items-center gap-2.5 rounded-lg border-l-[3px] px-3 py-2 text-[13px] font-medium duration-200 animate-in fade-in slide-in-from-top-2',
        TONS[ton],
        className,
      )}
    >
      {Icone && <Icone className="size-4 shrink-0" aria-hidden="true" />}
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}
