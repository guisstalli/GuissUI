'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { useNotifications } from '@/components/ui/notifications';

import {
  useCancelEvent,
  useCloseEvent,
  useDeleteEvent,
  useReopenEvent,
  useRestoreEvent,
} from '../api/event-actions';
import { useEventStats } from '../api/get-inscriptions';
import type { EventStaff } from '../types/schemas';

import { NombreInscrits } from './nombre-inscrits';

export type GesteEvenement =
  | 'supprimer'
  | 'annuler'
  | 'cloturer'
  | 'retablir'
  | 'rouvrir';

const TEXTES: Record<
  GesteEvenement,
  { titre: string; texte: string; bouton: string; doux?: boolean }
> = {
  supprimer: {
    titre: 'Supprimer cet événement ?',
    texte: 'Il disparaît de la liste et du site.',
    bouton: 'Supprimer',
  },
  annuler: {
    titre: 'Annuler cet événement ?',
    texte: 'Les inscriptions seront fermées et les inscrits prévenus.',
    bouton: "Annuler l'événement",
  },
  cloturer: {
    titre: 'Clôturer cet événement ?',
    texte: 'Les personnes non pointées passeront « Absent ».',
    bouton: 'Clôturer',
  },
  retablir: {
    titre: 'Rétablir cet événement ?',
    texte:
      "Il repasse « Planifié » et ses inscrits sont prévenus qu'il est maintenu. Si la date est passée, corrigez-la ensuite par « Modifier ».",
    bouton: 'Rétablir',
    doux: true,
  },
  rouvrir: {
    titre: 'Rouvrir cet événement ?',
    texte:
      "Les absents de la clôture repassent « Inscrit ». Aucun message n'est envoyé aux inscrits.",
    bouton: 'Rouvrir',
    doux: true,
  },
};

interface GesteEvenementDialogProps {
  geste: GesteEvenement;
  event: EventStaff;
  onFermer: () => void;
}

/**
 * Chaque changement d'état se confirme. Le 14/09/2026, un clic a annulé un
 * événement ; le 16/09, un autre a marqué 29 inscrits absents la veille.
 */
export function GesteEvenementDialog({
  geste,
  event,
  onFermer,
}: GesteEvenementDialogProps) {
  const { addNotification } = useNotifications();
  const fini = (title: string) => () => {
    addNotification({ type: 'success', title });
    onFermer();
  };

  const supprimer = useDeleteEvent(event.id, { onSuccess: fini('Supprimé') });
  const annuler = useCancelEvent(event.id, {
    onSuccess: fini('Annulé · inscrits prévenus'),
  });
  const cloturer = useCloseEvent(event.id, { onSuccess: fini('Clôturé') });
  const retablir = useRestoreEvent(event.id, {
    onSuccess: fini('Rétabli · inscrits prévenus'),
  });
  const rouvrir = useReopenEvent(event.id, {
    onSuccess: ({ inscriptions_remises: remises }) =>
      fini(
        `Rouvert · ${remises} ${remises > 1 ? 'inscriptions remises' : 'inscription remise'}`,
      )(),
  });
  const gestes: Record<
    GesteEvenement,
    { faire: () => void; enCours: boolean }
  > = {
    supprimer: {
      faire: () => supprimer.mutate(),
      enCours: supprimer.isPending,
    },
    annuler: { faire: () => annuler.mutate(), enCours: annuler.isPending },
    cloturer: { faire: () => cloturer.mutate(), enCours: cloturer.isPending },
    retablir: { faire: () => retablir.mutate(), enCours: retablir.isPending },
    rouvrir: { faire: () => rouvrir.mutate(), enCours: rouvrir.isPending },
  };

  const { titre, texte, bouton, doux } = TEXTES[geste];
  const { faire, enCours } = gestes[geste];
  const compte = geste === 'annuler' || geste === 'supprimer';
  const { data: stats } = useEventStats(event.id, compte);
  // L'API refuse de supprimer un événement qui a des inscrits.
  const inscrits = stats ? stats.inscrits + stats.presents : 0;
  const bloque = geste === 'supprimer' && inscrits > 0;

  return (
    <Dialog open onOpenChange={onFermer}>
      <DialogContent role="alertdialog" className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>{titre}</DialogTitle>
          <DialogDescription>
            « {event.titre} ». {texte}
          </DialogDescription>
        </DialogHeader>
        {compte && <NombreInscrits eventId={event.id} />}
        {bloque && (
          <p role="alert" className="text-sm text-danger">
            Il a des inscrits : annulez-le plutôt, pour qu&apos;ils soient
            prévenus.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onFermer} disabled={enCours}>
            Non, garder
          </Button>
          <Button
            variant={doux ? 'default' : 'destructive'}
            onClick={faire}
            isLoading={enCours}
            disabled={enCours || bloque}
          >
            {bouton}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
