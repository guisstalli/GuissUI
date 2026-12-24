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

import type { EventStaff } from '../types/schemas';

import { NombreInscrits } from './nombre-inscrits';

interface RetirerEvenementDialogProps {
  event: EventStaff;
  enCours: boolean;
  onConfirmer: () => void;
  onFermer: () => void;
}

export function RetirerEvenementDialog({
  event,
  enCours,
  onConfirmer,
  onFermer,
}: RetirerEvenementDialogProps) {
  return (
    <Dialog open onOpenChange={onFermer}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Retirer « {event.titre} » du site ?</DialogTitle>
          <DialogDescription>
            La page publique ne s&apos;ouvre plus et personne ne peut plus
            s&apos;inscrire. Les inscriptions déjà prises restent, et les
            inscrits ne sont pas prévenus.
          </DialogDescription>
        </DialogHeader>
        <NombreInscrits eventId={event.id} />
        <DialogFooter>
          <Button variant="outline" onClick={onFermer} disabled={enCours}>
            Garder sur le site
          </Button>
          <Button
            variant="destructive"
            onClick={onConfirmer}
            disabled={enCours}
          >
            Oui, retirer du site
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
