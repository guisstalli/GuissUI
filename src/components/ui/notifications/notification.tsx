'use client';

import { Check, CircleAlert, Info, X } from 'lucide-react';

import { cn } from '@/lib/utils';

const TYPES = {
  info: { icone: Info, classe: 'bg-info-subtle text-info' },
  success: { icone: Check, classe: 'bg-success-subtle text-success' },
  warning: { icone: CircleAlert, classe: 'bg-warning-subtle text-warning' },
  error: { icone: X, classe: 'bg-danger-subtle text-danger' },
};

export type NotificationProps = {
  notification: {
    id: string;
    type: keyof typeof TYPES;
    title: string;
    message?: string;
  };
  onDismiss: (id: string) => void;
};

export const Notification = ({
  notification: { id, type, title, message },
  onDismiss,
}: NotificationProps) => {
  const { icone: Icone, classe } = TYPES[type];

  return (
    <div
      role={type === 'error' || type === 'warning' ? 'alert' : 'status'}
      aria-label={title}
      className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-xl border border-border bg-popover py-2.5 pl-3.5 pr-2 text-sm text-popover-foreground shadow-lg duration-200 animate-in fade-in slide-in-from-bottom-2 sm:max-w-md"
    >
      <span
        className={cn(
          'inline-flex size-6 shrink-0 items-center justify-center rounded-full',
          classe,
        )}
      >
        <Icone className="size-3.5" strokeWidth={3} aria-hidden="true" />
      </span>
      {/* Une ligne quand le texte est court ; il passe à la ligne sinon,
          jamais coupé : une erreur doit se lire en entier. */}
      <p className="min-w-0 break-words">
        <span className="font-medium">{title}</span>
        {message ? (
          <>
            {' '}
            <span className="text-muted-foreground">{message}</span>
          </>
        ) : null}
      </p>
      <button
        type="button"
        className="cible cible-icone inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
        onClick={() => {
          onDismiss(id);
        }}
      >
        <span className="sr-only">Fermer</span>
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
};
