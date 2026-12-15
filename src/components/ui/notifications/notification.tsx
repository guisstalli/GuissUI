'use client';

import { Info, CircleAlert, CircleX, CircleCheck, X } from 'lucide-react';

import { cn } from '@/lib/utils';

// La couleur dit l'état (filet à gauche + icône), jamais une décoration.
const styles = {
  info: { filet: 'border-l-info', icone: 'text-info', Icone: Info },
  success: {
    filet: 'border-l-success',
    icone: 'text-success',
    Icone: CircleCheck,
  },
  warning: {
    filet: 'border-l-warning',
    icone: 'text-warning',
    Icone: CircleAlert,
  },
  error: { filet: 'border-l-danger', icone: 'text-danger', Icone: CircleX },
};

export type NotificationProps = {
  notification: {
    id: string;
    type: keyof typeof styles;
    title: string;
    message?: string;
  };
  onDismiss: (id: string) => void;
};

export const Notification = ({
  notification: { id, type, title, message },
  onDismiss,
}: NotificationProps) => {
  const { filet, icone, Icone } = styles[type];

  return (
    <div className="flex w-full flex-col items-center space-y-4 sm:items-end">
      <div className="pointer-events-auto w-full max-w-sm overflow-hidden rounded-xl border border-border bg-card shadow-float duration-200 animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none">
        <div
          className={cn('border-l-4 p-4', filet)}
          role={type === 'error' || type === 'warning' ? 'alert' : 'status'}
          aria-label={title}
        >
          <div className="flex items-start">
            <div className="shrink-0">
              <Icone className={cn('size-5', icone)} aria-hidden="true" />
            </div>
            <div className="ml-3 w-0 flex-1 pt-0.5">
              <p className="text-sm font-semibold text-foreground">{title}</p>
              {message ? (
                <p className="mt-1 text-sm text-muted-foreground">{message}</p>
              ) : null}
            </div>
            <div className="ml-4 flex shrink-0">
              <button
                type="button"
                className="inline-flex rounded-sm text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  onDismiss(id);
                }}
              >
                <span className="sr-only">Fermer</span>
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
