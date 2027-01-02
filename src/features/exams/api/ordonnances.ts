/**
 * Multi-ordonnance API — un examen peut porter jusqu'à 2 ordonnances
 * distinctes (médicamenteuse + optique). Ce module fournit :
 *
 *   - useExamOrdonnances(type, examId) — liste les 0/1/2 ordonnances
 *   - useEnregistrerOrdonnance() — écrit l'une des deux
 *   - useDownloadOrdonnance() / useImprimerOrdonnance() — le PDF, par ID
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';
import {
  downloadPdf,
  messageEchecPdf,
  recupererPdf,
} from '@/utils/download-pdf';
import { imprimerPdf } from '@/utils/imprimer-pdf';

import type { PrescriptionData } from '../utils/ordonnance-schema';

import type { TypeExamen } from './valider-conclusion';

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

export const TypeOrdonnanceSchema = z.enum(['MEDICAMENTEUSE', 'OPTIQUE']);
export type TypeOrdonnance = z.infer<typeof TypeOrdonnanceSchema>;

const MedecinSchema = z
  .object({
    id: z.number(),
    email: z.string(),
    first_name: z.string().default(''),
    last_name: z.string().default(''),
    numero_ordre: z.string().default(''),
  })
  .nullable();

export const OrdonnanceListItemSchema = z.object({
  id: z.number(),
  type_ordonnance: TypeOrdonnanceSchema,
  type_ordonnance_label: z.string(),
  generated_at: z.string(),
  validite_mois: z.number(),
  has_file: z.boolean(),
  medecin: MedecinSchema,
  prescription_data: z.record(z.unknown()).nullable().default({}),
  notes_generales: z.string().default(''),
  prochain_rdv: z.string().default(''),
});

export type OrdonnanceListItem = z.infer<typeof OrdonnanceListItemSchema>;

const OrdonnanceListSchema = z.array(OrdonnanceListItemSchema);

// ---------------------------------------------------------------------------
// Fetchers
// ---------------------------------------------------------------------------

const urlExamen = (type: TypeExamen, examId: number): string =>
  `/depistage/examens/${type === 'adulte' ? 'adultes' : 'enfants'}/${examId}`;

const urlTelechargement = (ordonnanceId: number): string =>
  `/depistage/ordonnances/${ordonnanceId}/download/`;

const getExamOrdonnances = async (
  type: TypeExamen,
  examId: number,
): Promise<OrdonnanceListItem[]> => {
  const raw = await api.get<unknown>(`${urlExamen(type, examId)}/ordonnances/`);
  return OrdonnanceListSchema.parse(raw);
};

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/** Liste les ordonnances (0, 1 ou 2) liées à un examen. */
export const useExamOrdonnances = (
  type: TypeExamen,
  examId: number,
  enabled = true,
) =>
  useQuery({
    queryKey: ['ordonnances', type, examId] as const,
    queryFn: () => getExamOrdonnances(type, examId),
    enabled: enabled && examId > 0,
    retry: false,
  });

/** Récupère l'ordonnance d'un type donné (helper sur la liste). */
export const findOrdonnance = (
  list: OrdonnanceListItem[] | undefined,
  type: TypeOrdonnance,
): OrdonnanceListItem | undefined =>
  list?.find((o) => o.type_ordonnance === type);

/**
 * Écrit une ordonnance. L'API répond par son PDF : il est laissé de côté, il se
 * télécharge une fois l'examen terminé.
 */
export const useEnregistrerOrdonnance = () => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: ({
      type,
      examId,
      typeOrdonnance,
      prescriptionData,
    }: {
      type: TypeExamen;
      examId: number;
      typeOrdonnance: TypeOrdonnance;
      prescriptionData: PrescriptionData;
    }) =>
      recupererPdf(`${urlExamen(type, examId)}/ordonnance/`, {
        method: 'POST',
        body: {
          type_ordonnance: typeOrdonnance,
          prescription_data: prescriptionData,
        },
      }),
    onSuccess: (_pdf, { type, examId }) =>
      queryClient.invalidateQueries({
        queryKey: ['ordonnances', type, examId],
      }),
    onError: (error) =>
      addNotification({
        type: 'error',
        title: 'Ordonnance non enregistrée',
        message: messageEchecPdf(
          error,
          "L'ordonnance n'a pas pu être enregistrée. L'examen n'est pas terminé.",
        ),
      }),
  });
};

/**
 * Télécharge une ordonnance par son ID global. Le nom de fichier renvoyé
 * par le backend (Content-Disposition) suit le pattern
 * ``ordonnance_{type.lower()}_{id:06d}.pdf`` — on respecte la même
 * convention côté client pour ne pas dépendre du parsing du header.
 */
export const useDownloadOrdonnance = () => {
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: ({
      ordonnanceId,
      typeOrdonnance,
    }: {
      ordonnanceId: number;
      typeOrdonnance: TypeOrdonnance;
    }) =>
      downloadPdf(
        urlTelechargement(ordonnanceId),
        `ordonnance_${typeOrdonnance.toLowerCase()}_${String(ordonnanceId).padStart(6, '0')}.pdf`,
      ),
    onError: (error) => {
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: messageEchecPdf(
          error,
          "Impossible de télécharger l'ordonnance.",
        ),
      });
    },
  });
};

/** Ouvre la fenêtre d'impression du navigateur sur le PDF de l'ordonnance. */
export const useImprimerOrdonnance = () => {
  const { addNotification } = useNotifications();

  return useMutation({
    mutationFn: async (ordonnanceId: number) =>
      imprimerPdf(await recupererPdf(urlTelechargement(ordonnanceId))),
    onError: (error) =>
      addNotification({
        type: 'error',
        title: 'Erreur',
        message: messageEchecPdf(error, "Impossible d'imprimer l'ordonnance."),
      }),
  });
};
