'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/dialog/confirmation-dialog/confirmation-dialog';
import { useNotifications } from '@/components/ui/notifications';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';
import { ecrireMontant } from '@/utils/montant';

import { useDeletePrestation } from '../api/delete-prestation';
import { useUpdatePrestation } from '../api/update-prestation';
import type { Prestation } from '../types/schemas';

interface PrestationsTableProps {
  prestations: readonly Prestation[];
  /** Sans ce droit, le tableau se lit seulement. */
  gere: boolean;
  onModifier: (prestation: Prestation) => void;
}

export function PrestationsTable({
  prestations,
  gere,
  onModifier,
}: PrestationsTableProps) {
  return (
    <Table>
      <caption className="sr-only">Prestations</caption>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Prestation</TableHead>
          <TableHead>Prix</TableHead>
          <TableHead>Sur les factures</TableHead>
          {gere && <TableHead className="pr-4 text-right">Action</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {prestations.map((prestation) => (
          <TableRow key={prestation.id} className="h-12">
            <TableCell className="pl-4">
              <span className="block font-semibold">{prestation.libelle}</span>
              {prestation.description && (
                <span className="block text-xs text-muted-foreground">
                  {prestation.description}
                </span>
              )}
            </TableCell>
            <TableCell className="whitespace-nowrap tabular-nums">
              {ecrireMontant(prestation.prix)}
            </TableCell>
            <TableCell>
              <Badge variant={prestation.is_active ? 'succes' : 'neutre'}>
                {prestation.is_active ? 'Proposée' : 'Retirée'}
              </Badge>
            </TableCell>
            {gere && (
              <TableCell className="pr-4">
                <Gestes
                  prestation={prestation}
                  onModifier={() => onModifier(prestation)}
                />
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Gestes({
  prestation: { id, libelle, is_active },
  onModifier,
}: {
  prestation: Prestation;
  onModifier: () => void;
}) {
  const { addNotification } = useNotifications();
  const dire = (title: string) => () =>
    addNotification({ type: 'success', title });
  const basculer = useUpdatePrestation({
    onSuccess: dire(
      is_active
        ? `${libelle} : retirée des nouvelles factures`
        : `${libelle} : de nouveau proposée`,
    ),
  });
  const supprimer = useDeletePrestation({
    onSuccess: dire('Prestation supprimée'),
  });

  return (
    <span className="flex flex-wrap items-center justify-end gap-2">
      <Button
        variant="outline"
        aria-label={`Modifier la prestation ${libelle}`}
        onClick={onModifier}
      >
        Modifier
      </Button>
      <Button
        variant="outline"
        aria-label={
          is_active
            ? `Retirer des factures la prestation ${libelle}`
            : `Remettre sur les factures la prestation ${libelle}`
        }
        disabled={basculer.isPending}
        onClick={() => basculer.mutate({ id, is_active: !is_active })}
      >
        {is_active ? 'Retirer des factures' : 'Remettre'}
      </Button>
      {/* Retirer d'abord : une suppression ne se rattrape pas. */}
      {!is_active && (
        <ConfirmationDialog
          isDone={supprimer.isPending}
          title="Supprimer définitivement ?"
          body={`« ${libelle} » disparaît du catalogue. Les factures déjà faites gardent leur texte.`}
          cancelButtonText="Non"
          triggerButton={
            <Button
              variant="ghost"
              className="text-danger"
              aria-label={`Supprimer la prestation ${libelle}`}
              disabled={supprimer.isPending}
            >
              Supprimer
            </Button>
          }
          confirmButton={
            <Button variant="destructive" onClick={() => supprimer.mutate(id)}>
              Supprimer
            </Button>
          }
        />
      )}
    </span>
  );
}
