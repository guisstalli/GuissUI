import { queryOptions, useQueries, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Facture, PaginatedFactures } from '../types/schemas';

const getFacturesDuRdv = (rendezVousId: number): Promise<PaginatedFactures> =>
  api.get('/billing/factures/', {
    params: { rendez_vous_id: rendezVousId, limit: 20 },
    silentErrors: true,
  });

const aStatut =
  (...statuts: Facture['statut'][]) =>
  ({ statut }: Facture) =>
    statuts.includes(statut);

const lireFactureDuRdv = (rendezVousId: number) =>
  queryOptions({
    queryKey: ['factures', 'du-rdv', rendezVousId],
    queryFn: async (): Promise<Facture | null> => {
      const { results } = await getFacturesDuRdv(rendezVousId);
      return (
        results.find(aStatut('emise', 'payee')) ??
        results.find(aStatut('brouillon')) ??
        null
      );
    },
  });

/**
 * La facture d'un rendez-vous : d'abord celle déjà émise ou payée, sinon le
 * brouillon que l'API crée à la confirmation. Une facture annulée ne compte
 * pas : `null` veut dire « à facturer ».
 */
export const useFactureDuRdv = (rendezVousId: number | null) =>
  useQuery({
    ...lireFactureDuRdv(rendezVousId ?? 0),
    enabled: rendezVousId !== null,
  });

/** Les mêmes, pour plusieurs rendez-vous, dans leur ordre. */
export const useFacturesDesRdv = (rendezVousIds: readonly number[]) =>
  useQueries({ queries: rendezVousIds.map(lireFactureDuRdv) });
