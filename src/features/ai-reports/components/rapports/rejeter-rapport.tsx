'use client';

import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/form/textarea';
import { useNotifications } from '@/components/ui/notifications';

import { useRejectReport } from '../../api/reject-report';

/** Rejet sur place, avec son motif. */
export function RejeterRapport({
  reportId,
  onFermer,
}: {
  reportId: number;
  onFermer: () => void;
}) {
  const id = useId();
  const { addNotification } = useNotifications();
  const [motif, setMotif] = useState('');
  const [manque, setManque] = useState(false);
  const rejet = useRejectReport({
    mutationConfig: {
      onSuccess: () => {
        addNotification({ type: 'success', title: 'Rapport rejeté' });
        onFermer();
      },
    },
  });

  return (
    <div
      role="group"
      aria-labelledby={`${id}-titre`}
      className="flex flex-col gap-2.5 rounded-xl border border-danger bg-danger-subtle px-4 py-3.5"
    >
      <h3 id={`${id}-titre`} className="text-sm font-semibold text-foreground">
        Rejeter le rapport
      </h3>
      <label htmlFor={`${id}-motif`} className="text-sm font-medium">
        Motif du rejet
      </label>
      <Textarea
        id={`${id}-motif`}
        rows={2}
        maxLength={2000}
        value={motif}
        aria-required="true"
        aria-invalid={manque}
        aria-describedby={manque ? `${id}-erreur` : undefined}
        onChange={(event) => {
          setMotif(event.target.value);
          setManque(false);
        }}
      />
      {manque && (
        <p id={`${id}-erreur`} role="alert" className="text-[13px] text-danger">
          Écrivez le motif du rejet.
        </p>
      )}
      {rejet.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {rejet.error.message || "Le rejet n'a pas pu être enregistré."}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={rejet.isPending} onClick={onFermer}>
          Non, garder
        </Button>
        <Button
          variant="destructive"
          disabled={rejet.isPending}
          onClick={() => {
            const reason = motif.trim();
            if (!reason) {
              setManque(true);
              return;
            }
            rejet.mutate({ reportId, reason });
          }}
        >
          Rejeter
        </Button>
      </div>
    </div>
  );
}
