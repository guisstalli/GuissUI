'use client';

import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/form/checkbox';
import { Input } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';

import { useDeliverReport } from '../../api/deliver-report';
import {
  CANAUX,
  type Canal,
  lireDestinataires,
} from '../../utils/destinataires';

/** Diffusion sur place d'un rapport approuvé. */
export function DiffuserRapport({
  reportId,
  onFermer,
}: {
  reportId: number;
  onFermer: () => void;
}) {
  const id = useId();
  const { addNotification } = useNotifications();
  // Un canal absent est décoché ; le décocher oublie ses destinataires.
  const [saisies, setSaisies] = useState<Partial<Record<Canal, string>>>({});
  const [essaye, setEssaye] = useState(false);
  const envoi = useDeliverReport({
    mutationConfig: {
      onSuccess: () => {
        // Les messages partent après la réponse : rien n'est encore arrivé.
        addNotification({
          type: 'success',
          title: 'Envoi lancé',
          message:
            "Si aucun message ne part, le rapport revient à l'état « Approuvé ».",
        });
        onFermer();
      },
    },
  });

  const choisis = CANAUX.filter(({ cle }) => saisies[cle] !== undefined);
  const lus = choisis.map((canal) => ({
    ...canal,
    ...lireDestinataires(canal.cle, saisies[canal.cle] ?? ''),
  }));

  const envoyer = () => {
    setEssaye(true);
    if (lus.length === 0 || lus.some(({ erreur }) => erreur)) return;
    envoi.mutate({
      reportId,
      channels: lus.map(({ cle }) => cle),
      recipients: Object.fromEntries(lus.map(({ cle, liste }) => [cle, liste])),
    });
  };

  return (
    <div
      role="group"
      aria-labelledby={`${id}-titre`}
      className="flex flex-col gap-2.5 rounded-xl border border-border px-4 py-3.5"
    >
      <h3 id={`${id}-titre`} className="text-sm font-semibold">
        Diffuser le rapport approuvé
      </h3>
      <div className="flex flex-wrap gap-5">
        {CANAUX.map(({ cle, libelle }) => (
          <label
            key={cle}
            htmlFor={`${id}-${cle}`}
            className="cible flex cursor-pointer items-center gap-2 text-sm"
          >
            <Checkbox
              id={`${id}-${cle}`}
              checked={saisies[cle] !== undefined}
              onCheckedChange={(coche) =>
                setSaisies((avant) => ({
                  ...avant,
                  [cle]: coche === true ? '' : undefined,
                }))
              }
            />
            {libelle}
          </label>
        ))}
      </div>
      {lus.map(({ cle, champ, exemple, erreur }) => {
        const montree = essaye ? erreur : undefined;
        return (
          <div key={cle} className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-d-${cle}`} className="text-sm font-medium">
              {champ}
            </label>
            <Input
              id={`${id}-d-${cle}`}
              placeholder={exemple}
              value={saisies[cle] ?? ''}
              aria-invalid={Boolean(montree)}
              aria-describedby={montree ? `${id}-d-${cle}-erreur` : undefined}
              onChange={(event) =>
                setSaisies((avant) => ({ ...avant, [cle]: event.target.value }))
              }
            />
            {montree && (
              <p
                id={`${id}-d-${cle}-erreur`}
                role="alert"
                className="text-[13px] text-danger"
              >
                {montree}
              </p>
            )}
          </div>
        );
      })}
      {essaye && lus.length === 0 && (
        <p role="alert" className="text-[13px] text-danger">
          Choisissez au moins un canal.
        </p>
      )}
      {envoi.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {envoi.error.message || "Le rapport n'a pas pu être diffusé."}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={envoi.isPending} onClick={onFermer}>
          Annuler
        </Button>
        <Button disabled={envoi.isPending} onClick={envoyer}>
          {envoi.isPending ? 'Envoi…' : 'Envoyer'}
        </Button>
      </div>
    </div>
  );
}
