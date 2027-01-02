'use client';

import { MessageSquare } from 'lucide-react';
import { useState, type ComponentProps } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { Skeleton } from '@/components/ui/skeleton';

import { useMessages } from '../api/get-messages';
import {
  CHANNEL_LABELS,
  type AllowedSender,
  type ChannelMessage,
} from '../types';

const PAR_PAGE = 50;

type Etat = [
  libelle: string,
  variante: ComponentProps<typeof Badge>['variant'],
];

/**
 * « Remis » seulement quand le fournisseur l'a confirmé : un message accepté
 * peut encore échouer, l'écran ne doit pas promettre plus.
 */
const ETATS: Record<ChannelMessage['direction'], Record<string, Etat>> = {
  out: {
    pending: ['En attente', 'neutre'],
    queued: ['Accepté', 'neutre'],
    sent: ['Envoyé', 'neutre'],
    delivered: ['Remis', 'succes'],
    failed: ['Non remis', 'danger'],
  },
  in: {
    received: ['Reçu', 'neutre'],
    queued: ['Reçu', 'neutre'],
    processed: ['Traité', 'succes'],
    rejected: ['Refusé', 'danger'],
    failed: ['Non traité', 'danger'],
  },
};

const quand = (iso: string) => {
  const date = new Date(iso);
  const jour = date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
  });
  const heure = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${jour} · ${heure.replace(':', ' h ')}`;
};

/** Journal simple : date, qui, canal, texte, état. */
export function Messages({
  liaisons,
  nomDe,
}: {
  liaisons: AllowedSender[];
  nomDe: (liaison: AllowedSender) => string;
}) {
  const [limite, setLimite] = useState(PAR_PAGE);
  const { data, isPending, isError, isFetching, refetch } = useMessages(limite);

  if (isPending) return <Skeleton className="h-48" />;

  const qui = ({ channel, peer }: ChannelMessage) => {
    const liaison = liaisons.find(
      (l) => l.channel === channel && l.identifier === peer,
    );
    return liaison ? nomDe(liaison) : peer;
  };
  const messages = data?.results ?? [];

  return (
    <>
      {isError && (
        <Bandeau
          ton="anormal"
          className="mb-2"
          action={
            <Button
              variant="outline"
              size="sm"
              disabled={isFetching}
              onClick={() => refetch()}
            >
              Réessayer
            </Button>
          }
        >
          {data
            ? "Les messages n'ont pas pu être mis à jour : la liste peut être ancienne."
            : "Impossible de charger les messages. Ce n'est pas un journal vide."}
        </Bandeau>
      )}
      {data && messages.length === 0 && (
        <EtatVide icone={MessageSquare}>Aucun message.</EtatVide>
      )}
      {messages.length > 0 && (
        <ListeLignes aria-label="Messages">
          {messages.map((message) => {
            const [libelle, variante] = ETATS[message.direction][
              message.status
            ] ?? [message.status, 'neutre' as const];
            return (
              <li
                key={`${message.direction}-${message.id}`}
                className="grid items-baseline gap-x-4 gap-y-1 py-2.5 text-sm md:grid-cols-[110px_minmax(0,200px)_minmax(0,1fr)_auto]"
              >
                <span className="text-xs tabular-nums text-muted-foreground">
                  {quand(message.created_at)}
                </span>
                <span className="break-words font-semibold">
                  {message.direction === 'out' && (
                    <span className="font-normal text-muted-foreground">
                      À{' '}
                    </span>
                  )}
                  {qui(message)}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    · {CHANNEL_LABELS[message.channel]}
                  </span>
                </span>
                <span className="whitespace-pre-wrap break-words">
                  {message.body}
                </span>
                <Badge variant={variante}>{libelle}</Badge>
              </li>
            );
          })}
        </ListeLignes>
      )}
      {data && data.count > messages.length && messages.length > 0 && (
        <div className="mt-3 text-center">
          <Button
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => setLimite((n) => n + PAR_PAGE)}
          >
            Afficher plus
          </Button>
        </div>
      )}
    </>
  );
}
