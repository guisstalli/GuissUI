'use client';

import { Check, MoreHorizontal } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';
import { Initiales } from '@/components/ui/initiales/initiales';
import { useNotifications } from '@/components/ui/notifications';
import { TableCell, TableRow } from '@/components/ui/table/table';
import { aujourdhui } from '@/utils/dates-fr';
import { ecrireTelephone } from '@/utils/fiche-patient';

import {
  useConfirmRdv,
  useMarkAbsent,
  useMarkPresent,
} from '../api/rdv-actions';
import type { RendezVous } from '../types/schemas';
import { formatSlot } from '../utils/format';
import { estOuvert, LIBELLES_STATUT } from '../utils/journee';
import { nomPatient, VARIANTE_STATUT } from '../utils/statuts';

import { AnnulerRdvDialog } from './annuler-rdv-dialog';

interface LigneRdvProps {
  rdv: RendezVous;
  /** La personne agit ; sinon la colonne Actions n'existe pas. */
  agit: boolean;
  /** Le prochain attendu : son bouton « Présent » ressort. */
  prochain: boolean;
  /** Facture d'un rendez-vous honoré, composée par la page. */
  facture?: ReactNode;
}

export function LigneRdv({ rdv, agit, prochain, facture }: LigneRdvProps) {
  const nom = nomPatient(rdv);
  const telephone = ecrireTelephone(rdv.patient_phone);
  const etat = (
    <Badge variant={VARIANTE_STATUT[rdv.statut]}>
      {LIBELLES_STATUT[rdv.statut]}
    </Badge>
  );

  return (
    <TableRow className="h-14">
      <TableCell className="w-[72px] pl-3 sm:pl-4">
        <span className="inline-block min-w-[52px] rounded-md bg-surface-muted py-1 text-center text-[13px] font-semibold tabular-nums">
          {formatSlot(rdv.heure_debut)}
        </span>
      </TableCell>
      <TableCell>
        <span className="flex items-center gap-2.5">
          <Initiales nom={nom} className="hidden sm:inline-flex" />
          <span className="min-w-0">
            <span className="block font-semibold">{nom}</span>
            <span className="block text-xs text-muted-foreground">
              {rdv.motif}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-muted-foreground md:hidden">
              {etat}
              {telephone}
            </span>
          </span>
        </span>
      </TableCell>
      <TableCell className="hidden whitespace-nowrap text-[13px] tabular-nums text-text-secondary md:table-cell">
        {telephone || '—'}
      </TableCell>
      <TableCell className="hidden md:table-cell">{etat}</TableCell>
      {agit && (
        <TableCell className="pr-3 text-right sm:pr-4">
          {estOuvert(rdv) ? (
            <ActionsRdv rdv={rdv} nom={nom} prochain={prochain} />
          ) : (
            facture
          )}
        </TableCell>
      )}
    </TableRow>
  );
}

function ActionsRdv({
  rdv,
  nom,
  prochain,
}: {
  rdv: RendezVous;
  nom: string;
  prochain: boolean;
}) {
  const [annulation, setAnnulation] = useState(false);
  const { addNotification } = useNotifications();
  const dire = (fait: string) => () =>
    addNotification({ type: 'success', title: `${fait} : ${nom}` });

  const confirmer = useConfirmRdv(rdv.id, { onSuccess: dire('Confirmé') });
  const present = useMarkPresent(rdv.id, { onSuccess: dire('Présent') });
  const absent = useMarkAbsent(rdv.id, { onSuccess: dire('Absent') });
  const enCours = confirmer.isPending || present.isPending || absent.isPending;
  // Personne n'est venu ni absent avant le jour dit.
  const jourVenu = rdv.date <= aujourdhui();

  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-2">
      {rdv.statut === 'en_attente' && (
        <Button
          variant="outline"
          disabled={enCours}
          isLoading={confirmer.isPending}
          aria-label={`Confirmer le rendez-vous de ${nom}`}
          onClick={() => confirmer.mutate()}
        >
          Confirmer
        </Button>
      )}
      {jourVenu && (
        <Button
          variant={prochain ? 'default' : 'outline'}
          disabled={enCours}
          isLoading={present.isPending}
          icon={<Check aria-hidden="true" />}
          aria-label={`Marquer ${nom} présent`}
          onClick={() => present.mutate()}
        >
          Présent
        </Button>
      )}
      {/* modal={false} : la question d'annulation s'ouvre depuis ce menu ; deux
          cadres modaux se disputeraient le focus sans fin. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            disabled={enCours}
            aria-label={`Autres actions pour ${nom}`}
          >
            <MoreHorizontal aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[210px]">
          {jourVenu && (
            <DropdownMenuItem onSelect={() => absent.mutate()}>
              Absent
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="text-danger focus:text-danger"
            onSelect={() => setAnnulation(true)}
          >
            Annuler le rendez-vous
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {annulation && (
        <AnnulerRdvDialog rdv={rdv} onFermer={() => setAnnulation(false)} />
      )}
    </span>
  );
}
