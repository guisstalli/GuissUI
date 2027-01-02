'use client';

import { Brain, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

import {
  useEffacerMemoireAssistant,
  useMemoireAssistant,
  useSupprimerNoteMemoire,
} from '../../api/memoire';

/** Bouton « Mémoire » ouvrant la liste des notes retenues par l'assistant. */
export function BoutonMemoireAssistant() {
  const [ouvert, setOuvert] = useState(false);
  const [confirmerTout, setConfirmerTout] = useState(false);
  const { data, isPending, isError, refetch } = useMemoireAssistant(ouvert);
  const supprimer = useSupprimerNoteMemoire();
  const toutEffacer = useEffacerMemoireAssistant();

  const items =
    data?.items ??
    (data?.notes ?? []).map((note, index) => ({
      id: -(index + 1),
      note,
      created_at: '',
    }));
  const suppressionParId = Boolean(data?.items);

  return (
    <Dialog
      open={ouvert}
      onOpenChange={(prochain) => {
        setOuvert(prochain);
        if (!prochain) setConfirmerTout(false);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm">
          <Brain className="mr-1.5 size-4" aria-hidden="true" />
          Mémoire
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Mémoire de l&apos;assistant</DialogTitle>
          <DialogDescription>
            Préférences durables retenues uniquement pour votre compte. Aucune
            donnée patient n&apos;y est enregistrée.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-72 space-y-2 overflow-y-auto py-1">
          {isPending ? (
            <Skeleton className="h-16 w-full rounded-lg" />
          ) : isError ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
              <span>Impossible de charger la mémoire.</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refetch()}
              >
                Réessayer
              </Button>
            </div>
          ) : items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              L&apos;assistant n&apos;a encore rien retenu pour votre compte.
            </p>
          ) : (
            <ul className="space-y-2" aria-label="Notes retenues">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border bg-surface-subtle p-3 text-sm"
                >
                  <span className="min-w-0 flex-1 break-words">
                    {item.note}
                  </span>
                  {suppressionParId && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Oublier : ${item.note}`}
                      disabled={supprimer.isPending}
                      onClick={() => supprimer.mutate(item.id)}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          {items.length > 0 && !confirmerTout && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmerTout(true)}
            >
              Tout effacer
            </Button>
          )}
          {items.length > 0 && confirmerTout && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                Effacer toute la mémoire ?
              </span>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={toutEffacer.isPending}
                onClick={() => {
                  toutEffacer.mutate(undefined, {
                    onSuccess: () => setConfirmerTout(false),
                  });
                }}
              >
                Confirmer
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmerTout(false)}
              >
                Annuler
              </Button>
            </div>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setOuvert(false)}
          >
            Fermer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
