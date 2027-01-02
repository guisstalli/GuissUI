'use client';

import Link from 'next/link';

import { buttonVariants } from '@/components/ui/button/button';
import { useUser } from '@/lib/auth';
import { accueilDuRole } from '@/lib/authorization';
import { cn } from '@/utils/cn';

interface LienAccueilProps {
  /** Par défaut, le nom de la page d'accueil du rôle. */
  libelle?: string;
  className?: string;
}

/** Bouton vers l'accueil du rôle connecté, jamais vers une page interdite. */
export function LienAccueil({ libelle, className }: LienAccueilProps) {
  const { user } = useUser();
  const { href, retour } = accueilDuRole(user?.role);

  return (
    <Link href={href} replace className={cn(buttonVariants(), className)}>
      {libelle ?? retour}
    </Link>
  );
}
