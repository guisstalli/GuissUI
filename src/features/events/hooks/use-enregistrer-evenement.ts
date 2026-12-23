import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createEvent } from '../api/create-event';
import { publishEvent } from '../api/publish-event';
import { updateEvent } from '../api/update-event';
import { updateEventImage, uploadEventImage } from '../api/upload-event-image';
import type { FormulaireEvenement, PhotoAffiche } from '../types/formulaire';
import type { EventStaff, ImageEvenement } from '../types/schemas';
import { photoAEnvoyer, photoDe, versEnvoi } from '../utils/valeurs-formulaire';

async function envoyerPhoto(
  photo: PhotoAffiche | null,
): Promise<ImageEvenement | null> {
  if (!photo) return null;
  if (photo.image && !photoAEnvoyer(photo)) return photo.image;
  const textes = { alt: photo.alt.trim(), credit: photo.credit.trim() };
  if (photo.fichier) {
    return uploadEventImage({
      fichier: photo.fichier,
      ...textes,
      usage: 'affiche',
    });
  }
  return photo.image ? updateEventImage(photo.image.id, textes) : null;
}

type Demande = {
  event: EventStaff | undefined;
  valeurs: FormulaireEvenement;
  publier: boolean;
};

export type Resultat = {
  event: EventStaff;
  /** Ce qui est parti, photo en ligne comprise : sert à retrouver ce qui a été tapé depuis. */
  envoyees: FormulaireEvenement;
  /** L'événement est enregistré, mais sa mise en ligne a été refusée. */
  publicationRefusee: boolean;
};

/**
 * Enregistre en trois temps : la photo, l'événement, puis sa mise en ligne.
 * Un refus de publication ne perd pas la saisie : le brouillon existe déjà.
 */
export function useEnregistrerEvenement({
  onPhotoEnvoyee,
}: {
  /** Évite de renvoyer la photo si l'étape suivante échoue. */
  onPhotoEnvoyee: (image: ImageEvenement, envoyee: PhotoAffiche | null) => void;
}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      event,
      valeurs,
      publier,
    }: Demande): Promise<Resultat> => {
      const image = await envoyerPhoto(valeurs.photo);
      if (image) onPhotoEnvoyee(image, valeurs.photo);
      const envoyees = { ...valeurs, photo: image && photoDe(image) };
      const data = versEnvoi(valeurs, image?.id ?? null);
      // Une modification ne dit rien de la publication : quelqu'un d'autre a pu
      // publier ou retirer l'événement entre-temps.
      const enregistre = event
        ? await updateEvent({ eventId: event.id, data })
        : await createEvent({ ...data, publication: 'brouillon' });
      if (!publier)
        return { event: enregistre, envoyees, publicationRefusee: false };
      try {
        return {
          event: await publishEvent(enregistre.id),
          envoyees,
          publicationRefusee: false,
        };
      } catch {
        // Le client d'API a déjà affiché la raison du refus.
        return { event: enregistre, envoyees, publicationRefusee: true };
      }
    },
    onSuccess: async ({ event }) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.setQueryData(['events', event.id], event);
    },
  });
}
