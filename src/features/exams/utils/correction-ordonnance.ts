import type { RefractionApi } from '../types/api-schemas';

import { mapRefractionApiToForm } from './api-to-form-mappers';
import { ecrireDioptries } from './avis-refraction';
import { memeValeur } from './fusion-saisie';
import { ecrireNombre } from './mesures-du-jour';
import type { PrescriptionData } from './ordonnance-schema';

export type Correction = NonNullable<PrescriptionData['correction_optique']>;

/** Chemins des valeurs dans le formulaire de l'ordonnance. */
export const CHAMPS_CORRECTION = [
  'od.sphere',
  'od.cylindre',
  'od.axe',
  'og.sphere',
  'og.cylindre',
  'og.axe',
  'addition_od',
  'addition_og',
  'dp',
] as const;
export type ChampCorrection = (typeof CHAMPS_CORRECTION)[number];
export type ValeursCorrection = Record<ChampCorrection, number | null>;

export const LIBELLES_CORRECTION: Record<ChampCorrection, string> = {
  'od.sphere': 'Sphère, œil droit',
  'od.cylindre': 'Cylindre, œil droit',
  'od.axe': 'Axe, œil droit',
  'og.sphere': 'Sphère, œil gauche',
  'og.cylindre': 'Cylindre, œil gauche',
  'og.axe': 'Axe, œil gauche',
  addition_od: 'Addition, œil droit',
  addition_og: 'Addition, œil gauche',
  dp: 'Distance pupillaire',
};

export function ecrireValeurCorrection(
  champ: ChampCorrection,
  valeur: unknown,
): string {
  if (typeof valeur !== 'number' || Number.isNaN(valeur)) return 'vide';
  return champ.endsWith('axe') || champ === 'dp'
    ? ecrireNombre(valeur)
    : ecrireDioptries(valeur);
}

export const valeursCorrection = (
  correction: Correction | null | undefined,
): ValeursCorrection => ({
  'od.sphere': correction?.od?.sphere ?? null,
  'od.cylindre': correction?.od?.cylindre ?? null,
  'od.axe': correction?.od?.axe ?? null,
  'og.sphere': correction?.og?.sphere ?? null,
  'og.cylindre': correction?.og?.cylindre ?? null,
  'og.axe': correction?.og?.axe ?? null,
  addition_od: correction?.addition_od ?? null,
  addition_og: correction?.addition_og ?? null,
  dp: correction?.dp ?? null,
});

/**
 * Correction prescrite à la réfraction, et elle seule : l'API comble chaque
 * valeur absente par la mesure, ce qui écrirait un verre que personne n'a prescrit.
 */
export function correctionPrescrite(
  refraction: RefractionApi | null | undefined,
): Correction | null {
  const r = mapRefractionApiToForm(refraction);
  if (!r) return null;
  const correction = {
    od: {
      sphere: r.od_sphere_avec_correction,
      cylindre: r.od_cylinder_avec_correction,
      axe: r.od_axis_avec_correction,
    },
    og: {
      sphere: r.og_sphere_avec_correction,
      cylindre: r.og_cylinder_avec_correction,
      axe: r.og_axis_avec_correction,
    },
  };
  const prescrite = [
    correction.od.sphere,
    correction.od.cylindre,
    correction.og.sphere,
    correction.og.cylindre,
    r.addition_od,
    r.addition_og,
  ].some((valeur) => typeof valeur === 'number');
  return prescrite
    ? {
        ...correction,
        addition_od: r.addition_od,
        addition_og: r.addition_og,
        dp: r.dp,
      }
    : null;
}

/** Réfraction mesurée, telle que l'API la propose quand rien n'est prescrit. */
const correctionMesuree = (
  refraction: RefractionApi | null | undefined,
): Correction => {
  const r = mapRefractionApiToForm(refraction);
  return {
    od: { sphere: r?.od_sphere, cylindre: r?.od_cylinder, axe: r?.od_axis },
    og: { sphere: r?.og_sphere, cylindre: r?.og_cylinder, axe: r?.og_axis },
    dp: r?.dp,
  };
};

export interface SourceCorrection {
  prescrite: boolean;
  valeurs: ValeursCorrection;
}

/** Ce que la réfraction enregistrée donne aujourd'hui à une ordonnance. */
export function sourceCorrection(
  refraction: RefractionApi | null | undefined,
): SourceCorrection {
  const prescrite = correctionPrescrite(refraction);
  return {
    prescrite: !!prescrite,
    valeurs: valeursCorrection(prescrite ?? correctionMesuree(refraction)),
  };
}

/**
 * L'ordonnance enregistrée s'écarte-t-elle de la correction prescrite ? Une
 * addition ou une distance ajoutée sur l'ordonnance seule n'est pas un écart,
 * et son axe est enregistré en degrés entiers.
 */
export function correctionDiffere(
  ordonnance: Correction | null | undefined,
  prescrite: Correction,
): boolean {
  const ecrites = valeursCorrection(ordonnance);
  const voulues = valeursCorrection(prescrite);
  return CHAMPS_CORRECTION.some((champ) => {
    const voulue = voulues[champ];
    if (voulue === null && !champ.includes('.')) return false;
    return !memeValeur(
      ecrites[champ],
      champ.endsWith('axe') && voulue !== null ? Math.round(voulue) : voulue,
    );
  });
}
