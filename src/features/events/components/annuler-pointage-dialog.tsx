'use client';

import { Loader2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/form/input';

import {
  MOTIF_ANNULATION_MAX,
  useAnnulerPointage,
} from '../api/annuler-pointage';

interface AnnulerPointageDialogProps {
  eventId: number;
  inscriptionId: number;
  /** « Prénom Nom » : pour que l'agent vérifie qu'il annule la bonne personne. */
  participant: string;
  onClose: () => void;
}

/**
 * Annulation d'un pointage fait par erreur. Le motif est obligatoire : le
 * journal d'audit dit QUOI a changé, jamais POURQUOI.
 *
 * Le dialogue est monté à la demande (et non gardé fermé), de sorte que le
 * motif d'une annulation ne survive jamais jusqu'à la suivante.
 */
export function AnnulerPointageDialog({
  eventId,
  inscriptionId,
  participant,
  onClose,
}: AnnulerPointageDialogProps) {
  const [motif, setMotif] = useState('');
  const annuler = useAnnulerPointage(eventId, { onSuccess: onClose });
  const motifVide = motif.trim().length === 0;

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Annuler le pointage de {participant}</DialogTitle>
          <DialogDescription>
            La personne redevient « inscrite » et l&apos;examen ouvert par ce
            pointage est supprimé. Possible seulement tant que cet examen est
            vide ; sinon, la correction passe par le dossier.
          </DialogDescription>
        </DialogHeader>

        <label htmlFor="motif-annulation" className="block text-sm font-medium">
          Motif de l&apos;annulation
          <Input
            id="motif-annulation"
            value={motif}
            maxLength={MOTIF_ANNULATION_MAX}
            onChange={(e) => setMotif(e.target.value)}
            placeholder="ex. pointé par erreur, mauvaise personne"
            className="mt-1"
          />
          <span className="mt-1 block text-xs font-normal text-muted-foreground">
            Obligatoire. Consigné au journal d&apos;audit avec votre nom.
          </span>
        </label>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Garder le pointage
          </Button>
          <Button
            variant="destructive"
            disabled={motifVide || annuler.isPending}
            onClick={() => annuler.mutate({ inscriptionId, motif })}
          >
            {annuler.isPending && (
              <Loader2 className="mr-1.5 size-4 animate-spin" />
            )}
            Annuler le pointage
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
