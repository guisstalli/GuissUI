'use client';

import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/form/textarea';
import { useNotifications } from '@/components/ui/notifications';
import { useGardeNavigation } from '@/hooks/use-garde-navigation';

import { useUpdateReportMarkdown } from '../../api/update-report-markdown';

/** Correction du texte d'un rapport à relire. Le serveur garde l'original. */
export function ModifierTexte({
  reportId,
  texte,
  onFermer,
}: {
  reportId: number;
  texte: string;
  onFermer: () => void;
}) {
  const id = useId();
  const { addNotification } = useNotifications();
  const [brouillon, setBrouillon] = useState(texte);
  const [vide, setVide] = useState(false);
  useGardeNavigation(
    () => brouillon !== texte,
    'Les modifications de ce rapport ne sont pas enregistrées.',
  );

  const enregistrement = useUpdateReportMarkdown({
    mutationConfig: {
      onSuccess: () => {
        addNotification({ type: 'success', title: 'Texte enregistré' });
        onFermer();
      },
    },
  });

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="sr-only">
        Texte du rapport
      </label>
      <Textarea
        id={id}
        rows={18}
        value={brouillon}
        aria-invalid={vide}
        aria-describedby={vide ? `${id}-erreur` : undefined}
        onChange={(event) => {
          setBrouillon(event.target.value);
          setVide(false);
        }}
      />
      {vide && (
        <p id={`${id}-erreur`} role="alert" className="text-[13px] text-danger">
          Le texte ne peut pas être vide.
        </p>
      )}
      {enregistrement.isError && (
        <p role="alert" className="text-[13px] text-danger">
          Le texte n&apos;a pas pu être enregistré. Votre saisie est toujours là
          : réessayez.
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          disabled={enregistrement.isPending}
          onClick={onFermer}
        >
          Annuler
        </Button>
        <Button
          disabled={enregistrement.isPending}
          onClick={() => {
            if (!brouillon.trim()) {
              setVide(true);
              return;
            }
            enregistrement.mutate({ reportId, markdown: brouillon });
          }}
        >
          Enregistrer le texte
        </Button>
      </div>
    </div>
  );
}
