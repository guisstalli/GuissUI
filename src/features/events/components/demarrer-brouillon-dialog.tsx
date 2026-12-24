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

import { useStartEvent } from '../api/event-actions';
import { usePublishEvent } from '../api/publish-event';
import type { EventStaff } from '../types/schemas';

interface DemarrerBrouillonDialogProps {
  event: EventStaff;
  onFermer: () => void;
}

/** Un événement commencé ne se modifie plus : c'est le moment de le publier. */
export function DemarrerBrouillonDialog({
  event,
  onFermer,
}: DemarrerBrouillonDialogProps) {
  const demarrage = useStartEvent(event.id);
  const publication = usePublishEvent();
  const enCours = demarrage.isPending || publication.isPending;

  return (
    <Dialog open onOpenChange={onFermer}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Démarrer « {event.titre} » ?</DialogTitle>
          <DialogDescription>
            Cet événement n’est pas visible sur le site : le public ne peut pas
            s’y inscrire. Publiez-le d’abord, puis démarrez-le.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={enCours}
            onClick={() => demarrage.mutate(undefined, { onSuccess: onFermer })}
          >
            Démarrer sans publier
          </Button>
          <Button
            disabled={enCours}
            onClick={() =>
              publication.mutate(event.id, { onSuccess: onFermer })
            }
          >
            Publier d’abord
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
