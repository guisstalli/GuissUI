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
import { useNotifications } from '@/components/ui/notifications';
import { ecrireMontant } from '@/utils/montant';

import { useAnnulerFacture } from '../api/annuler-facture';
import type { Facture } from '../types/schemas';
import { nomFacture } from '../utils/factures';

interface AnnulerFactureDialogProps {
  facture: Facture;
  onFermer: () => void;
}

export function AnnulerFactureDialog({
  facture,
  onFermer,
}: AnnulerFactureDialogProps) {
  const { addNotification } = useNotifications();
  const annuler = useAnnulerFacture({
    mutationConfig: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: `Annulée : ${facture.numero}`,
        });
        onFermer();
      },
    },
  });
  const dejaPaye = Number(facture.montant_paye);

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogContent role="alertdialog" className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Annuler la facture {facture.numero} ?</DialogTitle>
          <DialogDescription>
            {nomFacture(facture)} · {ecrireMontant(facture.montant_total)}. Une
            facture annulée ne peut plus être encaissée.
            {dejaPaye > 0 &&
              ` Les ${ecrireMontant(dejaPaye)} déjà encaissés restent enregistrés.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onFermer}
            disabled={annuler.isPending}
          >
            Non, garder
          </Button>
          <Button
            variant="destructive"
            isLoading={annuler.isPending}
            disabled={annuler.isPending}
            onClick={() => annuler.mutate(facture.id)}
          >
            Annuler la facture
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
