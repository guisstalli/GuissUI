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

import { useDeleteSite } from '../api/delete-site';
import { useReactivateSite } from '../api/reactivate-site';
import type { Site } from '../types';

interface SitesTableProps {
  sites: readonly Site[];
  onModifier: (site: Site) => void;
}

export function SitesTable({ sites, onModifier }: SitesTableProps) {
  return (
    <Table>
      <caption className="sr-only">Sites</caption>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Nom</TableHead>
          <TableHead>Code</TableHead>
          <TableHead>État</TableHead>
          <TableHead className="pr-4 text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sites.map((site) => (
          <TableRow key={site.id} className="h-12">
            <TableCell className="pl-4 font-semibold">{site.libelle}</TableCell>
            <TableCell className="text-muted-foreground">{site.code}</TableCell>
            <TableCell>
              <Badge variant={site.is_active ? 'succes' : 'neutre'}>
                {site.is_active ? 'Actif' : 'Inactif'}
              </Badge>
            </TableCell>
            <TableCell className="pr-4">
              <Gestes site={site} onModifier={() => onModifier(site)} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Gestes({
  site: { id, libelle, is_active },
  onModifier,
}: {
  site: Site;
  onModifier: () => void;
}) {
  const { addNotification } = useNotifications();
  const dire = (title: string) => ({
    onSuccess: () => addNotification({ type: 'success', title }),
  });
  const desactiver = useDeleteSite({
    mutationConfig: dire(
      `${libelle} désactivé : il sort des listes, ses examens restent`,
    ),
  });
  const reactiver = useReactivateSite({
    mutationConfig: dire(`${libelle} réactivé`),
  });
  const siteId = id as number;

  return (
    <span className="flex flex-wrap items-center justify-end gap-2">
      <Button
        variant="outline"
        aria-label={`Modifier le site ${libelle}`}
        onClick={onModifier}
      >
        Modifier
      </Button>
      {is_active ? (
        <ConfirmationDialog
          isDone={desactiver.isPending}
          title="Désactiver ce site ?"
          body={`« ${libelle} » sort des listes de choix. Ses examens restent, et il peut être réactivé ici.`}
          cancelButtonText="Non"
          triggerButton={
            <Button
              variant="outline"
              aria-label={`Désactiver le site ${libelle}`}
              disabled={desactiver.isPending}
            >
              Désactiver
            </Button>
          }
          confirmButton={
            <Button
              variant="destructive"
              onClick={() => desactiver.mutate({ siteId })}
            >
              Désactiver
            </Button>
          }
        />
      ) : (
        <Button
          variant="outline"
          aria-label={`Réactiver le site ${libelle}`}
          disabled={reactiver.isPending}
          onClick={() => reactiver.mutate({ siteId })}
        >
          Réactiver
        </Button>
      )}
    </span>
  );
}
