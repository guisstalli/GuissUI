import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import { fetchAllPages, type PageEnvelope } from '@/lib/fetch-all-pages';

import type { Inscription } from '../types/inscription';

const TAILLE_PAGE = 200;

/**
 * Tous les inscrits d'un événement. L'écran cherche lui-même dedans : Entrée
 * pointe la seule personne trouvée, la liste doit donc toujours suivre ce qui
 * est tapé, sans attendre une réponse.
 */
export const useInscriptions = (eventId: number) =>
  useQuery({
    queryKey: ['events', eventId, 'inscriptions'],
    queryFn: () =>
      fetchAllPages(
        (page) =>
          api.get<PageEnvelope<Inscription>>(
            `/events/${eventId}/inscriptions/`,
            { params: page },
          ),
        TAILLE_PAGE,
      ),
    enabled: !!eventId,
    staleTime: 15_000,
  });

export type EventStats = {
  /** Pas encore pointés : ni les présents, ni les absents. */
  inscrits: number;
  presents: number;
  absents: number;
  annules: number;
  total: number;
  taux_presence: number;
};

export const getEventStats = (eventId: number): Promise<EventStats> =>
  api.get<EventStats>(`/events/${eventId}/statistiques/`);

export const useEventStats = (eventId: number, enabled = true) =>
  useQuery({
    queryKey: ['events', eventId, 'stats'],
    queryFn: () => getEventStats(eventId),
    enabled: enabled && !!eventId,
    staleTime: 15_000,
  });
