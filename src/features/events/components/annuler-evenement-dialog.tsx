'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { Label } from '@/components/ui/form/label';
import { Textarea } from '@/components/ui/form/textarea';

import { useCancelEvent } from '../api/event-actions';
import type { EventStaff } from '../types/schemas';

import { NombreInscrits } from './nombre-inscrits';

interface AnnulerEvenementDialogProps {
  event: EventStaff;
  onFermer: () => void;
}

/** Limite du serveur (`EventCancelInputSerializer`). */
const RAISON_MAX = 500;

/**
 * Le 14/09/2026, un clic dans le menu a annulé un événement par erreur :
 * l'annulation prévient aussi les inscrits, elle doit être délibérée.
 */
export function AnnulerEvenementDialog({
  event,
  onFermer,
}: AnnulerEvenementDialogProps) {
  const [raison, setRaison] = useState('');
  const { mutate: annuler, isPending } = useCancelEvent(event.id, {
    onSuccess: onFermer,
  });

  return (
    <Dialog open onOpenChange={onFermer}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Annuler « {event.titre} » ?</DialogTitle>
          <DialogDescription>
            Les inscrits recevront un message, ou passeront dans la liste « À
            appeler ». Un administrateur pourra rétablir l&apos;événement si
            c&apos;est une erreur.
          </DialogDescription>
        </DialogHeader>
        <NombreInscrits eventId={event.id} />
        <div className="grid gap-2">
          <Label htmlFor="raison-annulation">Raison de l’annulation</Label>
          <Textarea
            id="raison-annulation"
            value={raison}
            maxLength={RAISON_MAX}
            onChange={(e) => setRaison(e.target.value)}
            aria-describedby="raison-aide"
          />
          <p id="raison-aide" className="text-xs text-muted-foreground">
            Facultatif. Pour l’équipe : les inscrits ne la lisent pas.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onFermer} disabled={isPending}>
            Garder l&apos;événement
          </Button>
          <Button
            variant="destructive"
            onClick={() => annuler({ raison: raison.trim() })}
            disabled={isPending}
          >
            Oui, annuler l&apos;événement
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
