import { Check } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { classeBarreLigne, classeOngletLigne } from '@/components/ui/tabs/tabs';
import { cn } from '@/lib/utils';

interface OngletLien {
  href: string;
  libelle: ReactNode;
  /** Page en cours. */
  actif?: boolean;
  /** Étape terminée : pastille cochée, dite « fait » aux lecteurs d'écran. */
  fait?: boolean;
}

interface OngletsLiensProps {
  /** Nom accessible de la barre : « Mesures techniques ». */
  libelle: string;
  liens: ReadonlyArray<OngletLien>;
  className?: string;
}

/** Pastille verte d'une étape terminée, dans un onglet. */
export function PastilleFait() {
  return (
    <>
      <span
        className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-success text-white dark:text-primary-foreground"
        aria-hidden="true"
      >
        <Check className="size-[11px]" strokeWidth={3} />
      </span>
      <span className="sr-only">fait</span>
    </>
  );
}

/**
 * Onglets soulignés qui mènent à d'autres adresses. Pour des panneaux de la
 * même page : `Tabs` avec `<TabsList variant="ligne">`.
 */
export function OngletsLiens({ libelle, liens, className }: OngletsLiensProps) {
  return (
    <nav aria-label={libelle} className={cn(classeBarreLigne, className)}>
      {liens.map(({ href, libelle: texte, actif, fait }) => (
        <Link
          key={href}
          href={href}
          aria-current={actif ? 'page' : undefined}
          className={cn(
            classeOngletLigne,
            actif && 'font-semibold text-foreground after:bg-primary',
          )}
        >
          {texte} {fait && <PastilleFait />}
        </Link>
      ))}
    </nav>
  );
}
