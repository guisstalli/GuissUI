'use client';

import { Users } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { useNotifications } from '@/components/ui/notifications';

import { useCreateSender } from '../api/create-sender';
import { useDeleteSender } from '../api/delete-sender';
import { CHANNEL_LABELS, type AllowedSender } from '../types';

const jour = (iso: string) => new Date(iso).toLocaleDateString('fr-FR');

function Liaison({ liaison, nom }: { liaison: AllowedSender; nom: string }) {
  const { addNotification } = useNotifications();
  const [doute, setDoute] = useState(false);
  const retrait = useDeleteSender();
  const renvoi = useCreateSender({
    onSuccess: () =>
      addNotification({
        type: 'success',
        title: `Nouveau code envoyé à ${nom}`,
      }),
  });
  const active = liaison.confirmed;

  return (
    <div className="grid items-center gap-x-4 gap-y-1 py-2.5 text-sm md:grid-cols-[minmax(0,1fr)_90px_minmax(0,180px)_190px_minmax(240px,auto)]">
      <span className="truncate font-semibold">{nom}</span>
      <span>
        <Badge variant={liaison.channel === 'whatsapp' ? 'succes' : 'info'}>
          {CHANNEL_LABELS[liaison.channel]}
        </Badge>
      </span>
      <span className="truncate tabular-nums text-muted-foreground">
        {liaison.identifier}
      </span>
      <span>
        <Badge variant={active ? 'succes' : 'alerte'}>
          {active ? 'Active' : 'En attente de confirmation'}
        </Badge>
        <span className="block text-xs text-muted-foreground">
          Demandée le {jour(liaison.created_at)}
        </span>
      </span>
      {doute ? (
        <span
          role="group"
          aria-label={`Retirer l'accès de ${nom}`}
          className="flex flex-wrap items-center gap-2 md:justify-end"
        >
          Retirer l&apos;accès ?
          <Button
            size="sm"
            variant="outline"
            disabled={retrait.isPending}
            onClick={() => setDoute(false)}
          >
            Non, garder
          </Button>
          <Button
            size="sm"
            variant="destructive"
            disabled={retrait.isPending}
            onClick={() =>
              retrait.mutate(liaison.id, {
                onSuccess: () =>
                  addNotification({ type: 'success', title: 'Accès retiré' }),
              })
            }
          >
            Retirer
          </Button>
        </span>
      ) : (
        <span className="flex flex-wrap items-center gap-2 md:justify-end">
          {!active && (
            <Button
              size="sm"
              variant="ghost"
              disabled={renvoi.isPending}
              aria-label={`Renvoyer le code à ${nom}`}
              onClick={() =>
                renvoi.mutate({
                  channel: liaison.channel,
                  identifier: liaison.identifier,
                  user_id: liaison.user_id,
                  can_chat: liaison.can_chat,
                  can_trigger_actions: liaison.can_trigger_actions,
                })
              }
            >
              Renvoyer le code
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            aria-label={`Retirer l'accès de ${nom}`}
            onClick={() => setDoute(true)}
          >
            Retirer
          </Button>
        </span>
      )}
    </div>
  );
}

/** Comptes qui peuvent écrire à l'assistant, ou qui doivent encore confirmer. */
export function ComptesRelies({
  liaisons,
  nomDe,
}: {
  liaisons: AllowedSender[];
  nomDe: (liaison: AllowedSender) => string;
}) {
  if (liaisons.length === 0) {
    return (
      <EtatVide icone={Users}>
        Personne n&apos;est autorisé à écrire à l&apos;assistant.
      </EtatVide>
    );
  }
  return (
    <ListeLignes aria-label="Comptes reliés">
      {liaisons.map((liaison) => (
        <li key={`${liaison.channel}-${liaison.identifier}`}>
          <Liaison liaison={liaison} nom={nomDe(liaison)} />
        </li>
      ))}
    </ListeLignes>
  );
}
