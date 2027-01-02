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
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/form/textarea';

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
  const [manque, setManque] = useState(false);
  const annuler = useAnnulerPointage(eventId, { onSuccess: onClose });

  const confirmer = () => {
    if (!motif.trim()) {
      setManque(true);
      return;
    }
    annuler.mutate({ inscriptionId, motif });
  };

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onClose()}>
      <DialogContent role="alertdialog" className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Annuler le pointage de {participant} ?</DialogTitle>
          <DialogDescription>
            L&apos;inscription repasse « Inscrit » et l&apos;examen ouvert au
            pointage est retiré. Refusé si cet examen contient déjà des données.
            L&apos;annulation est notée au journal d&apos;audit.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-1.5">
          <label htmlFor="motif-annulation" className="text-sm font-medium">
            Motif{' '}
            <span className="font-normal text-muted-foreground">
              (obligatoire)
            </span>
          </label>
          <Textarea
            id="motif-annulation"
            value={motif}
            maxLength={MOTIF_ANNULATION_MAX}
            aria-required="true"
            aria-invalid={manque}
            aria-describedby="motif-annulation-erreur"
            placeholder="Ex. pointé à la place d'un autre inscrit"
            onChange={(e) => {
              setMotif(e.target.value);
              setManque(false);
            }}
          />
          <p
            id="motif-annulation-erreur"
            role={manque ? 'alert' : undefined}
            className="text-xs text-danger empty:hidden"
          >
            {manque && 'Indiquez le motif.'}
          </p>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={annuler.isPending}
          >
            Non, garder
          </Button>
          <Button
            variant="destructive"
            isLoading={annuler.isPending}
            disabled={annuler.isPending}
            onClick={confirmer}
          >
            Annuler le pointage
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
