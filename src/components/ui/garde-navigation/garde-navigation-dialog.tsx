'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/dialog';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

/** Question posée avant de perdre une saisie non enregistrée (voir le store). */
export function GardeNavigationDialog() {
  const demande = useGardeNavigationStore((etat) => etat.demande);
  const repondre = useGardeNavigationStore((etat) => etat.repondre);

  return (
    <AlertDialog
      open={demande !== null}
      onOpenChange={(ouvert) => {
        if (!ouvert) repondre(false);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{demande?.titre}</AlertDialogTitle>
          <AlertDialogDescription>
            {demande?.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Rester sur la page</AlertDialogCancel>
          <AlertDialogAction onClick={() => repondre(true)}>
            {demande?.libelleConfirmer}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
