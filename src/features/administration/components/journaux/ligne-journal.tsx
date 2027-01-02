'use client';

import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { initiales, pastilleDuRole } from '@/lib/apparence-role';
import { getRoleLabel, type Role, ROLES } from '@/lib/authorization';
import { nomDuCompte } from '@/lib/comptes';
import { cn } from '@/lib/utils';

import type { Compte } from '../../types/schemas';

/** Personne nommée par une ligne : son compte, ou ce qui en reste. */
export type Auteur = { nom: string; email: string; role?: string };

export const auteurDe = (
  compte: Compte | undefined,
  email: string | null | undefined,
  sinon: string,
): Auteur =>
  compte
    ? { nom: nomDuCompte(compte), email: compte.email, role: compte.role }
    : { nom: email || sinon, email: email ?? '' };

const roleEnClair = (role: string | undefined): string =>
  role && role in ROLES ? getRoleLabel(role as Role).toLowerCase() : '';

/** « 26/10 · 09 h 15 », avec l'année quand ce n'est pas la nôtre. */
const moment = (iso: string): string => {
  const date = new Date(iso);
  const memeAnnee = date.getFullYear() === new Date().getFullYear();
  return format(date, memeAnnee ? "dd/MM · HH 'h' mm" : "dd/MM/yy · HH 'h' mm");
};

/** « 26 octobre 2026 à 09 h 15 min 32 s ». */
export const momentExact = (iso: string): string =>
  format(new Date(iso), "d MMMM yyyy 'à' HH 'h' mm 'min' ss 's'", {
    locale: fr,
  });

interface LigneJournalProps {
  date: string;
  auteur: Auteur;
  children: ReactNode;
  /** Adresse IP, date exacte, valeurs : derrière un clic. */
  details?: ReactNode;
}

/** « Awa Exemple, accueil, a modifié une facture ». */
export function LigneJournal({
  date,
  auteur,
  children,
  details,
}: LigneJournalProps) {
  const { nom, email, role } = auteur;
  return (
    <li>
      <Collapsible className="px-4 py-2.5 text-sm">
        <div className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[120px_32px_minmax(0,1fr)_auto]">
          <time
            dateTime={date}
            className="col-span-3 text-[13px] tabular-nums text-muted-foreground sm:col-span-1"
          >
            {moment(date)}
          </time>
          <span
            aria-hidden="true"
            className={cn(
              'flex size-8 items-center justify-center rounded-full text-xs font-semibold',
              pastilleDuRole(role),
            )}
          >
            {initiales(nom === email ? '' : nom, email)}
          </span>
          <span className="min-w-0 break-words">
            <strong>{nom}</strong>{' '}
            <span className="text-muted-foreground">{roleEnClair(role)}</span>{' '}
            {children}
          </span>
          {details && (
            <CollapsibleTrigger asChild>
              <Button variant="ghost" aria-label={`Détails, ${moment(date)}`}>
                Détails
              </Button>
            </CollapsibleTrigger>
          )}
        </div>
        {details && (
          <CollapsibleContent className="mt-2 rounded-lg bg-surface-muted p-3 text-[13px]">
            {details}
          </CollapsibleContent>
        )}
      </Collapsible>
    </li>
  );
}

/** Une ligne « nom : valeur » dans les détails. */
export function Detail({
  libelle,
  children,
}: {
  libelle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-x-3 py-0.5 sm:grid-cols-[180px_minmax(0,1fr)]">
      <dt className="text-muted-foreground">{libelle}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
