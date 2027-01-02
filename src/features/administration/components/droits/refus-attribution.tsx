'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/dialog';

/** L'API ne donne pas de code de règle : son message est le seul repère. */
const REGLE = 'Un compte administrateur ne peut recevoir';
const CODE = /\b[a-z_]+(?:\.[a-z_]+)+\b/g;

interface RefusAttributionProps {
  message: string;
  nommer: (code: string) => string;
  onClose: () => void;
}

/** Le refus du serveur, avec le nom des droits à la place de leur code. */
export function RefusAttribution({
  message,
  nommer,
  onClose,
}: RefusAttributionProps) {
  return (
    <AlertDialog open onOpenChange={(ouvert) => !ouvert && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {message.includes(REGLE)
              ? "Refusé par la politique d'attribution"
              : 'Changement refusé'}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {message.replace(CODE, nommer)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={onClose}>Compris</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
