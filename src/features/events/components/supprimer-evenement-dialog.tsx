'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';

import { useDeleteEvent } from '../api/event-actions';
import type { EventStaff } from '../types/schemas';

interface SupprimerEvenementDialogProps {
  event: EventStaff;
  onFermer: () => void;
}

export function SupprimerEvenementDialog({
  event,
  onFermer,
}: SupprimerEvenementDialogProps) {
  const { mutate: supprimer, isPending } = useDeleteEvent(event.id, {
    onSuccess: onFermer,
  });

  return (
    <Dialog open onOpenChange={onFermer}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Supprimer « {event.titre} » ?</DialogTitle>
          <DialogDescription>
            L&apos;événement disparaît de la liste et du site. S&apos;il a des
            inscrits, la suppression est refusée : annulez-le plutôt, pour
            qu&apos;ils soient prévenus.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onFermer} disabled={isPending}>
            Garder l&apos;événement
          </Button>
          <Button
            variant="destructive"
            onClick={() => supprimer()}
            disabled={isPending}
          >
            Supprimer l&apos;événement
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
