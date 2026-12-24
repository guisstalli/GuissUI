'use client';

import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/ui/dialog/confirmation-dialog/confirmation-dialog';
import { useNotifications } from '@/components/ui/notifications';

import { useActionCompte, type ActionCompte } from '../../api/action-compte';

interface ActionSecuriteProps {
  userId: number;
  action: ActionCompte;
  titre: string;
  etat: string;
  bouton: string;
  question: string;
  consequence: string;
  fait: string;
  desactive?: boolean;
}

export function ActionSecurite({
  userId,
  action,
  titre,
  etat,
  bouton,
  question,
  consequence,
  fait,
  desactive = false,
}: ActionSecuriteProps) {
  const { addNotification } = useNotifications();
  const { mutate, isPending, isSuccess, reset } = useActionCompte({
    onSuccess: () => addNotification({ type: 'success', title: fait }),
  });

  return (
    <li className="flex items-center justify-between gap-4 p-3">
      <div>
        <p className="font-medium">{titre}</p>
        <p className="text-muted-foreground">{etat}</p>
      </div>
      <ConfirmationDialog
        isDone={isSuccess}
        icon="info"
        title={question}
        body={consequence}
        triggerButton={
          <Button
            variant="outline"
            size="sm"
            disabled={desactive}
            onClick={() => reset()}
          >
            {bouton}
          </Button>
        }
        confirmButton={
          <Button
            disabled={isPending}
            onClick={() => mutate({ id: userId, action })}
          >
            Confirmer
          </Button>
        }
      />
    </li>
  );
}
