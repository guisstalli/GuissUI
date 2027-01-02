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
import { dateLongue } from '@/utils/dates-fr';

import { useCancelRdvStaff } from '../api/rdv-actions';
import type { RendezVous } from '../types/schemas';
import { formatSlot } from '../utils/format';
import { nomPatient } from '../utils/statuts';

interface AnnulerRdvDialogProps {
  rdv: RendezVous;
  onFermer: () => void;
}

/** L'annulation prévient le patient aussitôt : elle se confirme. */
export function AnnulerRdvDialog({ rdv, onFermer }: AnnulerRdvDialogProps) {
  const { addNotification } = useNotifications();
  const { mutate: annuler, isPending } = useCancelRdvStaff(rdv.id, {
    onSuccess: () => {
      addNotification({
        type: 'success',
        title: `Annulé : ${nomPatient(rdv)}`,
      });
      onFermer();
    },
  });

  return (
    <Dialog open onOpenChange={onFermer}>
      <DialogContent role="alertdialog" className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Annuler ce rendez-vous ?</DialogTitle>
          <DialogDescription>
            {nomPatient(rdv)}, {dateLongue(rdv.date)} à{' '}
            {formatSlot(rdv.heure_debut)}. Le patient sera prévenu.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onFermer} disabled={isPending}>
            Non, garder
          </Button>
          <Button
            variant="destructive"
            onClick={() => annuler()}
            isLoading={isPending}
            disabled={isPending}
          >
            Annuler le rendez-vous
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
