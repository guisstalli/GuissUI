import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { api } from '@/lib/api-client';

import { detecteurSchema, type Detecteur } from '../types/types';

const reponseSchema = z.object({ detecteurs: z.array(detecteurSchema) });

/** Détecteurs de séries : des agrégats par site, jamais un dossier. */
export const getDetecteurs = async (): Promise<Detecteur[]> =>
  reponseSchema.parse(
    await api.get('/analytics/qualite/detecteurs/', {
      silentErrors: true,
      silentForbidden: true,
    }),
  ).detecteurs;

export const getDetecteursQueryOptions = () =>
  queryOptions({
    queryKey: ['qualite', 'detecteurs'],
    queryFn: getDetecteurs,
    // Le serveur garde son calcul 15 minutes.
    staleTime: 15 * 60_000,
  });

export const useDetecteurs = () => useQuery(getDetecteursQueryOptions());
