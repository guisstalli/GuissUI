import type { ReactNode } from 'react';

import { initiales, pastilleDuRole } from '@/lib/apparence-role';
import { nomDuCompte } from '@/lib/comptes';
import { cn } from '@/lib/utils';

import type { Compte } from '../../types/schemas';

/** Carte de gauche : la liste où l'on choisit un groupe ou une personne. */
export function CarteListe({
  titre,
  children,
}: {
  titre: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={titre}
      className="self-start rounded-xl border border-border bg-card"
    >
      <h2 className="border-b border-border px-4 py-3 text-base font-semibold">
        {titre}
      </h2>
      <div className="flex flex-col gap-2 p-3">{children}</div>
    </section>
  );
}

/** Une ligne à choisir dans la colonne de gauche. */
export function Choix({
  actif,
  onChoisir,
  titre,
  detail,
  avant,
  apres,
}: {
  actif: boolean;
  onChoisir: () => void;
  titre: string;
  detail: string;
  avant?: ReactNode;
  apres?: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-current={actif || undefined}
      onClick={onChoisir}
      className={cn(
        'cible flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface-muted',
        actif && 'bg-primary-subtle font-semibold',
      )}
    >
      {avant}
      <span className="min-w-0 flex-1">
        <span className="block break-words">{titre}</span>
        <span className="block text-xs font-normal text-muted-foreground">
          {detail}
        </span>
      </span>
      {apres}
    </button>
  );
}

export function PastilleCompte({ compte }: { compte: Compte }) {
  const nom = nomDuCompte(compte);
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
        pastilleDuRole(compte.role),
      )}
    >
      {initiales(nom === compte.email ? '' : nom, compte.email)}
    </span>
  );
}
