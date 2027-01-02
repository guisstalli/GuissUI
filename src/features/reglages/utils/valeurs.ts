import { CAPABILITY, type CapabilityCode } from '@/lib/capabilities';
import { sansAccent } from '@/utils/texte';

import type { Reglage } from '../types';

import {
  A_COCHER,
  estAilleurs,
  familleDe,
  motDe,
  NOMS,
  rangDeFamille,
} from './familles';

export const nomDe = ({ cle, libelle }: Reglage) =>
  NOMS[cle] ?? (libelle || cle);

const nombre = (valeur: number | string) =>
  String(valeur).replace('.', ',').replace('-', '−');
const avecUnite = (texte: string, unite: string) =>
  unite ? `${texte} ${unite}` : texte;
const estNombre = ({ type }: Reglage) =>
  type === 'entier' || type === 'decimal';
const codes = (valeur: unknown) =>
  String(valeur ?? '')
    .split(',')
    .map((code) => code.trim())
    .filter(Boolean);

/** Valeur lisible d'un réglage. */
export function afficher(reglage: Reglage): string {
  const { cle, type, valeur, choix, unite } = reglage;
  if (type === 'booleen') return valeur ? 'Oui' : 'Non';
  if (cle in A_COCHER) {
    return codes(valeur).map(motDe).join(', ') || 'Aucun';
  }
  if (valeur === null || valeur === undefined || valeur === '') return 'Vide';
  if (choix.length > 0) return motDe(String(valeur));
  return estNombre(reglage)
    ? avecUnite(nombre(String(valeur)), unite)
    : String(valeur);
}

/** Texte du champ à l'ouverture de la modification. */
export function brouillonDe({ type, valeur }: Reglage): string {
  if (valeur === null || valeur === undefined) return '';
  if (type === 'booleen') return valeur ? 'oui' : 'non';
  return type === 'texte' ? String(valeur) : String(valeur).replace('.', ',');
}

/** « nombre entier, 1 à 30 ans ». Vide si l'API ne donne pas de bornes. */
export function bornesDe(reglage: Reglage): string {
  const { type, minimum, maximum, unite } = reglage;
  if (!estNombre(reglage)) return '';
  return [
    type === 'entier' && 'nombre entier',
    minimum !== null &&
      maximum !== null &&
      `${nombre(minimum)} à ${avecUnite(nombre(maximum), unite)}`,
  ]
    .filter(Boolean)
    .join(', ');
}

/** Seuils de fiabilité : « à vérifier » reste sous « fiable ». */
function erreurEntreSeuils(
  cle: string,
  valeur: number,
  registre: readonly Reglage[],
): string | undefined {
  const lire = (autre: string) =>
    Number(registre.find((r) => r.cle === autre)?.valeur ?? NaN);
  if (
    cle === 'fiabilite_seuil_a_verifier' &&
    valeur >= lire('fiabilite_seuil_fiable')
  ) {
    return 'Doit rester sous le seuil « fiable ».';
  }
  if (
    cle === 'fiabilite_seuil_fiable' &&
    valeur <= lire('fiabilite_seuil_a_verifier')
  ) {
    return 'Doit rester au-dessus du seuil « à vérifier ».';
  }
  return undefined;
}

type Lecture = { valeur: unknown } | { erreur: string };

/** Ce qui part à l'API, ou ce qui l'empêche. Les bornes sont les siennes. */
export function lireBrouillon(
  reglage: Reglage,
  brouillon: string,
  registre: readonly Reglage[],
): Lecture {
  const { cle, type, minimum, maximum, nullable, defaut, unite } = reglage;
  const texte = brouillon.trim();

  if (type === 'booleen') return { valeur: texte === 'oui' };
  if (cle in A_COCHER) {
    return cle.startsWith('finalisation_') && !texte
      ? { erreur: 'Cochez au moins une mesure.' }
      : { valeur: texte };
  }
  if (!texte && nullable) return { valeur: null };

  if (estNombre(reglage)) {
    const lu = Number(
      texte.replace(/\s/g, '').replace(',', '.').replace('−', '-'),
    );
    if (!texte || Number.isNaN(lu)) return { erreur: 'Écrivez un nombre.' };
    if (type === 'entier' && !Number.isInteger(lu)) {
      return { erreur: 'Écrivez un nombre entier.' };
    }
    if (
      (minimum !== null && lu < minimum) ||
      (maximum !== null && lu > maximum)
    ) {
      return {
        erreur:
          minimum !== null && maximum !== null
            ? `Entre ${nombre(minimum)} et ${avecUnite(nombre(maximum), unite)}.`
            : 'Hors des bornes admises.',
      };
    }
    const erreur = erreurEntreSeuils(cle, lu, registre);
    return erreur ? { erreur } : { valeur: lu };
  }

  // Un texte dont la valeur de départ est vide peut le redevenir.
  return !texte && defaut !== ''
    ? { erreur: 'La valeur ne peut pas être vide.' }
    : { valeur: texte };
}

/**
 * Droit exigé en plus de l'administration. L'API refuse sans l'annoncer dans
 * sa liste : le savoir ici évite un bouton qui finirait en refus.
 */
export function droitDe(cle: string): CapabilityCode | undefined {
  if (cle.startsWith('passerelle_ia_')) return CAPABILITY.AI_MODELS_MANAGE;
  if (
    cle === 'notification_secours_email' ||
    cle === 'notification_liste_appels'
  ) {
    return CAPABILITY.NOTIFICATIONS_REGLAGES;
  }
  return undefined;
}

export interface Famille {
  nom: string;
  reglages: Reglage[];
}

/** Familles non vides, dans l'ordre de l'écran, réduites à la recherche. */
export function ranger(
  registre: readonly Reglage[],
  recherche = '',
): Famille[] {
  const cherche = sansAccent(recherche.trim());
  const familles = new Map<string, Reglage[]>();
  for (const reglage of registre) {
    if (estAilleurs(reglage.cle)) continue;
    const famille = familleDe(reglage.cle);
    const texte = sansAccent(`${nomDe(reglage)} ${famille} ${reglage.cle}`);
    if (!texte.includes(cherche)) continue;
    familles.set(famille, [...(familles.get(famille) ?? []), reglage]);
  }
  return [...familles]
    .map(([nom, reglages]) => ({ nom, reglages }))
    .sort((a, b) => rangDeFamille(a.nom) - rangDeFamille(b.nom));
}
