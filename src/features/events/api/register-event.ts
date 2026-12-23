import { useMutation } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type {
  InscriptionConfirmation,
  InscriptionPubliqueInput,
} from '../types/schemas';

// `silentErrors` : l'erreur s'affiche dans le formulaire, pas dans une bulle.
export const registerEvent = (
  slug: string,
  data: InscriptionPubliqueInput,
): Promise<InscriptionConfirmation> =>
  api.post(`/events/public/${slug}/inscrire/`, data, { silentErrors: true });

export const useRegisterEvent = (
  slug: string,
  { onSuccess }: { onSuccess?: (data: InscriptionConfirmation) => void } = {},
) =>
  useMutation({
    mutationFn: (data: InscriptionPubliqueInput) => registerEvent(slug, data),
    onSuccess,
  });
