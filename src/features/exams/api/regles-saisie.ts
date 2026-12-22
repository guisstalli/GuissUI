import { queryOptions, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { z } from 'zod';

import { api } from '@/lib/api-client';

import { MOTIFS_BIOMICROSCOPIE } from '../utils/mesures-non-faites';
import {
  BORNES_SAISIE_REPLI,
  type BornesSaisie,
  definirBornesCourantes,
} from '../utils/retinoscopie-bornes';

const BorneSchema = z.object({ min: z.number(), max: z.number() });

const BornesSaisieSchema = z.object({
  retinoscopie_focale: BorneSchema,
  sphere_prescrite: BorneSchema,
});

const CodeLibelleSchema = z.object({ code: z.string(), libelle: z.string() });

const MotifsMesuresSchema = z.object({
  motifs_biomicroscopie: z.array(CodeLibelleSchema).optional(),
});

export const getBornesSaisieQueryOptions = () =>
  queryOptions({
    queryKey: ['depistage', 'bornes-saisie'] as const,
    queryFn: async (): Promise<BornesSaisie> =>
      BornesSaisieSchema.parse(await api.get('/depistage/bornes-saisie/')),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

/** Bornes à jour ; repli sur les valeurs par défaut si l'API est indisponible. */
export const useBornesSaisie = (): BornesSaisie => {
  const { data } = useQuery(getBornesSaisieQueryOptions());
  useEffect(() => {
    if (data) definirBornesCourantes(data);
  }, [data]);
  return data ?? BORNES_SAISIE_REPLI;
};

export const getMotifsMesuresQueryOptions = () =>
  queryOptions({
    queryKey: ['depistage', 'protocole', 'motifs-mesures'] as const,
    queryFn: async () =>
      MotifsMesuresSchema.parse(
        await api.get('/depistage/protocole/motifs-mesures/'),
      ),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

/** Motifs de biomicroscopie de l'API ; repli sur la liste locale si absente. */
export const useMotifsBiomicroscopie = (): readonly {
  code: string;
  libelle: string;
}[] => {
  const { data } = useQuery(getMotifsMesuresQueryOptions());
  return data?.motifs_biomicroscopie?.length
    ? data.motifs_biomicroscopie
    : MOTIFS_BIOMICROSCOPIE;
};
