import { useMutation } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { ImageEvenement } from '../types/schemas';

export type EnvoiImage = {
  fichier: File;
  alt: string;
  credit: string;
  usage: 'affiche' | 'texte';
};

export const uploadEventImage = ({
  fichier,
  alt,
  credit,
  usage,
}: EnvoiImage): Promise<ImageEvenement> => {
  const corps = new FormData();
  corps.append('fichier', fichier);
  corps.append('alt', alt);
  corps.append('credit', credit);
  corps.append('usage', usage);
  return api.upload<ImageEvenement>('/events/images/', corps);
};

/** Corrige la description ou l'auteur d'une photo déjà envoyée, sans la renvoyer. */
export const updateEventImage = (
  imageId: string,
  textes: { alt: string; credit: string },
): Promise<ImageEvenement> => api.patch(`/events/images/${imageId}/`, textes);

export const useUploadEventImage = () =>
  useMutation({ mutationFn: uploadEventImage });
