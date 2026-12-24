'use client';

import { CheckCheck } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { TablePagination } from '@/components/ui/table/pagination';
import { cn } from '@/utils/cn';

import { useNotifications } from '../../api/get-notifications';
import { useMarkAllRead } from '../../api/mark-all-read';
import { useMarkRead } from '../../api/mark-read';
import type { AppNotification } from '../../types/schemas';
import { ilYA } from '../../utils/dates';
import { EtatChargement } from '../etat-chargement';
import { EtatErreur } from '../etat-erreur';

const PAR_PAGE = 20;

const FILTRES = [
  { libelle: 'Toutes', nonLues: false },
  { libelle: 'Non lues', nonLues: true },
];

function NotificationLigne({
  notification,
}: {
  notification: AppNotification;
}) {
  const { mutate: marquerLue, isPending } = useMarkRead();
  const { id, title, message, is_read: estLue, created_at } = notification;

  return (
    <li
      aria-label={title}
      className="grid grid-cols-[10px_minmax(0,1fr)] gap-x-4 gap-y-1 border-t px-6 py-4 sm:grid-cols-[10px_minmax(0,1fr)_auto]"
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-1.5 size-2.5 rounded-full',
          estLue ? 'bg-border' : 'bg-primary',
        )}
      />
      <div>
        <p className={cn('text-[15px]', !estLue && 'font-semibold')}>
          {title}
          {!estLue && <span className="sr-only"> (non lue)</span>}
        </p>
        <p className="break-words text-[13px] text-muted-foreground">
          {message}
        </p>
      </div>
      <div className="col-start-2 flex flex-wrap items-center gap-x-3 sm:col-start-3">
        <time
          dateTime={created_at}
          className="whitespace-nowrap text-[13px] text-muted-foreground"
        >
          {ilYA(created_at)}
        </time>
        {!estLue && (
          <Button
            variant="ghost"
            className="-ml-3 h-9 sm:ml-0"
            disabled={isPending}
            aria-label={`Marquer comme lue : ${title}`}
            onClick={() => marquerLue(id)}
          >
            Marquer comme lue
          </Button>
        )}
      </div>
    </li>
  );
}

export function PourMoiListe() {
  const [nonLues, setNonLues] = useState(false);
  const [page, setPage] = useState(1);
  const { data, isPending, isFetching, refetch } = useNotifications({
    params: {
      ...(nonLues && { is_read: false }),
      limit: PAR_PAGE,
      offset: (page - 1) * PAR_PAGE,
    },
  });
  const { mutate: toutMarquer, isPending: marquageEnCours } = useMarkAllRead();

  const totalPages = Math.ceil((data?.count ?? 0) / PAR_PAGE);
  // La dernière page s'est vidée (tout y est lu) : revenir à celle qui existe.
  if (data && page > Math.max(1, totalPages)) setPage(Math.max(1, totalPages));
  const vide = nonLues
    ? 'Vous avez tout lu.'
    : 'Vous n’avez pas encore de notification.';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div role="group" aria-label="Filtrer" className="flex gap-2">
          {FILTRES.map((filtre) => (
            <Button
              key={filtre.libelle}
              variant={filtre.nonLues === nonLues ? 'secondary' : 'ghost'}
              className="h-10"
              aria-pressed={filtre.nonLues === nonLues}
              onClick={() => {
                setNonLues(filtre.nonLues);
                setPage(1);
              }}
            >
              {filtre.libelle}
            </Button>
          ))}
        </div>
        {data?.results.some((n) => !n.is_read) && (
          <Button
            variant="outline"
            className="h-10"
            disabled={marquageEnCours}
            onClick={() => toutMarquer()}
          >
            <CheckCheck className="size-4" aria-hidden="true" />
            Tout marquer comme lu
          </Button>
        )}
      </div>
      {isPending ? (
        <EtatChargement libelle="Chargement de vos notifications" />
      ) : !data ? (
        <EtatErreur
          message="Vos notifications n’ont pas pu être chargées."
          onReessayer={() => void refetch()}
          enCours={isFetching}
        />
      ) : data.results.length === 0 ? (
        <p className="border-t px-6 py-10 text-center text-sm text-muted-foreground">
          {vide}
        </p>
      ) : (
        <ul>
          {data.results.map((notification) => (
            <NotificationLigne
              key={notification.id}
              notification={notification}
            />
          ))}
        </ul>
      )}
      {totalPages > 1 && (
        <TablePagination
          totalPages={totalPages}
          currentPage={page}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
