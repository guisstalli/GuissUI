'use client';

import { Check, MoreHorizontal, Pencil, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown/dropdown';
import { paths } from '@/config/paths';
import {
  type GesteEvenement,
  GesteEvenementDialog,
} from '@/features/events/components/geste-evenement-dialog';
import type { EventStaff } from '@/features/events/types/schemas';
import { aujourdhui } from '@/features/events/utils/filtres-evenements';
import { nombreInscrits } from '@/features/events/utils/libelles';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

const LIBELLES: Record<GesteEvenement, string> = {
  supprimer: 'Supprimer',
  annuler: "Annuler l'événement",
  cloturer: 'Clôturer',
  retablir: "Rétablir l'événement",
  rouvrir: 'Rouvrir',
};
const DEFINITIFS: GesteEvenement[] = ['supprimer', 'annuler'];

/** Gestes que le serveur accepte dans l'état de l'événement. */
function gestesPossibles(
  event: EventStaff,
  peutRetablir: boolean,
): GesteEvenement[] {
  switch (event.statut) {
    case 'planifie':
      // Sans limite de places, la liste ne sait pas s'il y a des inscrits : la
      // fenêtre le lit, et bloque la suppression s'il y en a.
      return nombreInscrits(event) ? ['annuler'] : ['supprimer', 'annuler'];
    case 'en_cours':
      return ['cloturer', 'annuler'];
    case 'termine':
      // Le dernier jour passé, les absents le sont vraiment.
      return peutRetablir &&
        (event.date_fin ?? event.date_event) >= aujourdhui()
        ? ['rouvrir']
        : [];
    default:
      return peutRetablir ? ['retablir'] : [];
  }
}

/** Un geste principal par ligne ; le reste dans le menu. */
export function EventActions({ event }: { event: EventStaff }) {
  const [geste, setGeste] = useState<GesteEvenement | null>(null);
  // Même capacité que le serveur (`EventRestoreApi`, `EventReopenApi`).
  const peutRetablir = useHasCapability(CAPABILITY.CONFIG_MANAGE);
  const gestes = gestesPossibles(event, peutRetablir);
  const modifiable = event.statut === 'planifie';
  const brouillon = modifiable && event.publication === 'brouillon';
  const inscrits = paths.events.staff.inscriptions.getHref(event.id);

  return (
    <div className="flex items-center justify-end gap-2">
      {brouillon ? (
        <Button variant="outline" asChild>
          <Link
            href={paths.events.staff.edit.getHref(event.id)}
            aria-label={`Continuer le brouillon ${event.titre}`}
          >
            <Pencil aria-hidden="true" />
            Continuer
          </Link>
        </Button>
      ) : event.statut === 'en_cours' ? (
        <Button asChild>
          <Link href={inscrits} aria-label={`Pointer : ${event.titre}`}>
            <Check aria-hidden="true" />
            Pointer
          </Link>
        </Button>
      ) : (
        event.statut !== 'annule' && (
          <Button variant="outline" asChild>
            <Link href={inscrits} aria-label={`Inscrits : ${event.titre}`}>
              <Users aria-hidden="true" />
              Inscrits
            </Link>
          </Button>
        )
      )}

      {/* modal={false} : la question s'ouvre depuis ce menu. Menu modal et
          fenêtre modale se disputent le focus et laissent le
          `pointer-events: none` de Radix bloqué sur la page. */}
      {(modifiable || gestes.length > 0) && (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Autres actions pour ${event.titre}`}
            >
              <MoreHorizontal aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {modifiable && (
              <DropdownMenuItem asChild>
                <Link href={paths.events.staff.edit.getHref(event.id)}>
                  Modifier
                </Link>
              </DropdownMenuItem>
            )}
            {gestes.map((g) => (
              <DropdownMenuItem
                key={g}
                onSelect={() => setGeste(g)}
                className={
                  DEFINITIFS.includes(g)
                    ? 'text-danger focus:text-danger'
                    : undefined
                }
              >
                {LIBELLES[g]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {geste && (
        <GesteEvenementDialog
          geste={geste}
          event={event}
          onFermer={() => setGeste(null)}
        />
      )}
    </div>
  );
}
