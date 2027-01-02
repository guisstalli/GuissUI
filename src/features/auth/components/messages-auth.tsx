'use client';

import { CircleCheck } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';

/** Refus ou panne, au-dessus du bouton. */
export function ErreurAuth({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
    >
      {children}
    </div>
  );
}

/** Étape réussie, à la place du formulaire. Le curseur y va, il a perdu son bouton. */
export function ReussiteAuth({ children }: { children: ReactNode }) {
  const message = useRef<HTMLDivElement>(null);
  useEffect(() => message.current?.focus(), []);

  return (
    <div
      role="status"
      tabIndex={-1}
      ref={message}
      className="flex gap-2.5 text-sm focus:outline-none"
    >
      <CircleCheck
        aria-hidden
        className="mt-0.5 size-5 shrink-0 text-green-800 dark:text-green-400"
      />
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}
