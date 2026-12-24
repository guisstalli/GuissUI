import Link from 'next/link';
import type { ReactNode } from 'react';

import type { EventPublic } from '../../types/schemas';
import { lienInscription } from '../../utils/journee';

interface LienInscriptionProps {
  journee: EventPublic;
  className: string;
  children: ReactNode;
}

/** Mène au formulaire, ou à l'adresse choisie par l'organisateur dans un nouvel onglet. */
export function LienInscription({
  journee,
  className,
  children,
}: LienInscriptionProps) {
  const { href, externe } = lienInscription(journee);
  if (externe) {
    return (
      <a
        className={className}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
        <span className="sr-only"> (autre site, nouvel onglet)</span>
      </a>
    );
  }
  return (
    <Link className={className} href={href}>
      {children}
    </Link>
  );
}
