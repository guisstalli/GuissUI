import type { EnvoiImage } from '../api/upload-event-image';

/**
 * Limites annoncées par l'API (`POST events/images/`). Le serveur reste juge :
 * ce contrôle évite seulement d'envoyer pour rien une photo sur un réseau lent.
 */
export const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp'];
const POIDS_MAX_MO = 5;
const TAILLE_MIN = {
  affiche: { largeur: 1200, hauteur: 675 },
  texte: { largeur: 600, hauteur: 1 },
} as const;

export type Dimensions = { largeur: number; hauteur: number };

/** Lit la photo choisie, ou lève une erreur lisible par l'utilisateur. */
export async function verifierImage(
  fichier: File,
  usage: EnvoiImage['usage'],
): Promise<Dimensions> {
  if (!TYPES_IMAGE.includes(fichier.type)) {
    throw new Error('Choisissez une photo JPEG, PNG ou WebP.');
  }
  if (fichier.size > POIDS_MAX_MO * 1024 * 1024) {
    throw new Error(`La photo dépasse ${POIDS_MAX_MO} Mo.`);
  }
  const image = await createImageBitmap(fichier).catch(() => {
    throw new Error('Cette photo est illisible. Essayez-en une autre.');
  });
  const { width: largeur, height: hauteur } = image;
  image.close();
  const mini = TAILLE_MIN[usage];
  if (largeur < mini.largeur || hauteur < mini.hauteur) {
    throw new Error(
      usage === 'affiche'
        ? `Photo trop petite : il faut au moins ${mini.largeur} × ${mini.hauteur} pixels.`
        : `Image trop petite : il faut au moins ${mini.largeur} pixels de large.`,
    );
  }
  return { largeur, hauteur };
}
