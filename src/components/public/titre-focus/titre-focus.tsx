'use client';

import { type ReactNode, useEffect, useRef } from 'react';

interface TitreFocusProps {
  className?: string;
  children: ReactNode;
}

/** Titre d'un écran qui en remplace un autre : il reçoit le focus à son arrivée. */
export function TitreFocus({ className, children }: TitreFocusProps) {
  const titre = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titre.current?.focus({ preventScroll: true });
    titre.current?.scrollIntoView({ block: 'center' });
  }, []);
  return (
    <h1
      ref={titre}
      tabIndex={-1}
      className={className}
      style={{ outline: 'none' }}
    >
      {children}
    </h1>
  );
}
