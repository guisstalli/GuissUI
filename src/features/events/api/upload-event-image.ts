import { useMutation } from '@tanstack/react-query';

import { DELAIS } from '@/config/delais';
import { api } from '@/lib/api-client';
import { avecDelai } from '@/lib/delai';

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

/**
 * L'API n'a pas de route pour corriger la description ou l'auteur d'une photo
 * déjà envoyée : on relit la photo (publique, sans jeton) et on la renvoie avec
 * les nouveaux textes.
 */
export const relireImage = (image: ImageEvenement): Promise<File> =>
  avecDelai(DELAIS.TELEVERSEMENT_MS, async (signal) => {
    // fetch() direct requis : réponse binaire, non gérée par le client d'API.
    const reponse = await fetch(image.url_1600, { signal });
    if (!reponse.ok) throw new Error(`Photo illisible (${reponse.status})`);
    return new File([await reponse.blob()], `${image.id}.webp`, {
      type: 'image/webp',
    });
  });

export const useUploadEventImage = () =>
  useMutation({ mutationFn: uploadEventImage });
