import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import { reglagesSchema, type Reglages } from '../types';

/** GET /reglages/ : réservé à l'administration. */
export const getReglages = async (): Promise<Reglages> =>
  reglagesSchema.parse(await api.get('/reglages/', { silentErrors: true }));

export const getReglagesQueryOptions = () =>
  queryOptions({ queryKey: ['reglages'], queryFn: getReglages });

export const useReglages = () => useQuery(getReglagesQueryOptions());

/** Valeur d'un réglage métier, `undefined` s'il n'existe pas. */
export const valeurDe = (reglages: Reglages, cle: string): unknown =>
  reglages.metier.find((reglage) => reglage.cle === cle)?.valeur;
