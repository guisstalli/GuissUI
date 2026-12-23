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
import { useEventStats } from '../api/get-inscriptions';
import type { EventStaff } from '../types/schemas';

interface AnnulerEvenementDialogProps {
  event: EventStaff;
  onFermer: () => void;
}

/** Limite du serveur (`EventCancelInputSerializer`). */
const RAISON_MAX = 500;

function phraseInscrits(nombre: number): string {
  if (nombre === 0) return 'Personne n’est inscrit pour l’instant.';
  return nombre === 1
    ? '1 inscrit est concerné.'
    : `${nombre} inscrits sont concernés.`;
}

/**
 * Le 14/09/2026, un clic dans le menu a annulé un événement par erreur :
 * l'annulation prévient aussi les inscrits, elle doit être délibérée.
 */
export function AnnulerEvenementDialog({
  event,
  onFermer,
}: AnnulerEvenementDialogProps) {
  const [raison, setRaison] = useState('');
  const { data: stats, isError } = useEventStats(event.id);
  const { mutate: annuler, isPending } = useCancelEvent(event.id, {
    onSuccess: onFermer,
  });

  return (
    <Dialog open onOpenChange={onFermer}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Annuler « {event.titre} » ?</DialogTitle>
          <DialogDescription>
            Les inscrits seront prévenus que l&apos;événement est annulé. Un
            administrateur pourra le rétablir si c&apos;est une erreur.
          </DialogDescription>
        </DialogHeader>
        <p role="status" className="text-sm font-semibold">
          {stats && phraseInscrits(stats.inscrits)}
          {!stats &&
            (isError
              ? 'Le nombre d’inscrits n’a pas pu être lu.'
              : 'Lecture du nombre d’inscrits…')}
        </p>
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
            Obligatoire. Les inscrits liront cette raison.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onFermer} disabled={isPending}>
            Garder l&apos;événement
          </Button>
          <Button
            variant="destructive"
            onClick={() => annuler({ raison: raison.trim() })}
            disabled={isPending || !raison.trim()}
          >
            Oui, annuler l&apos;événement
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
