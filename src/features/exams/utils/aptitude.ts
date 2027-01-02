import type { VISION_APTITUDE } from '../types/schemas';

type Aptitude = (typeof VISION_APTITUDE)[number];

export const LIBELLES_APTITUDE: Record<Aptitude, string> = {
  compatible: 'Compatible',
  incompatible: 'Incompatible',
  a_risque: 'À risque',
};

export const TONS_APTITUDE: Record<Aptitude, 'succes' | 'danger' | 'alerte'> = {
  compatible: 'succes',
  incompatible: 'danger',
  a_risque: 'alerte',
};

/** Aptitude connue de l'écran, ou `null` (absente, ou code inconnu). */
export const lireAptitude = (
  valeur: string | null | undefined,
): Aptitude | null =>
  valeur && valeur in LIBELLES_APTITUDE ? (valeur as Aptitude) : null;
