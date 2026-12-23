import { useQuery } from '@tanstack/react-query';

import { fetchAllPages, type PageEnvelope } from '@/lib/fetch-all-pages';

import type { EventStaff } from '../types/schemas';

import { getStaffEvents } from './get-staff-events';

const TAILLE_PAGE = 100;

/**
 * Tous les événements, pages suivantes comprises : l'API ne filtre ni par
 * publication ni par texte, l'écran trie donc lui-même la liste complète.
 */
export const useAllStaffEvents = () =>
  useQuery({
    queryKey: ['events', 'staff', 'tous'],
    queryFn: () =>
      fetchAllPages(
        (page) => getStaffEvents(page) as Promise<PageEnvelope<EventStaff>>,
        TAILLE_PAGE,
      ),
    staleTime: 30_000,
  });
