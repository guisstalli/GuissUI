import dayjs from 'dayjs';
import { z } from 'zod';

import type { OptionChamp } from '@/components/ui/champ-saisie/champ-saisie';
import { AGE_MINIMAL_PERMIS, ageLe, jourEnClair } from '@/utils/fiche-patient';

import {
  type Driver,
  type DriverCreate,
  INSTRUCTION_VALUES,
  NIVEAU_INSTRUCTION_VALUES,
  PRISE_EN_CHARGE_VALUES,
  REGIONS,
  SERVICE_VALUES,
  TYPE_PERMIS_VALUES,
  VEHICULE_VALUES,
} from './schemas';

/**
 * Permis en cours de saisie : que du texte, vide tant que la question n'a pas
 * reçu de réponse. Aucune réponse n'est choisie d'avance.
 */
const champsTexte = {
  numero_permis: z.string(),
  type_permis: z.string(),
  autre_type_permis: z.string(),
  date_delivrance_permis: z.string(),
  date_peremption_permis: z.string(),
  annees_experience: z.string(),
  transporteur_professionnel: z.string(),
  service: z.string(),
  type_vehicule_conduit: z.string(),
  type_instruction_suivie: z.string(),
  niveau_instruction: z.string(),
  zone_de_residence: z.string(),
  prise_en_charge: z.string(),
};
export const PermisSaisieSchema = z.object(champsTexte);
export type PermisSaisie = z.infer<typeof PermisSaisieSchema>;
export type ChampPermis = keyof PermisSaisie;
export type PermisPourApi = Omit<DriverCreate, 'patient'>;

export const CHAMPS_PERMIS = Object.keys(champsTexte) as ChampPermis[];
export const PERMIS_VIDE = Object.fromEntries(
  CHAMPS_PERMIS.map((champ) => [champ, '']),
) as PermisSaisie;

// =============================================================================
// LIBELLÉS
// =============================================================================

/** Valeurs de l'API écrites sans accent, ou en capitales. */
const MOTS: Record<string, string> = {
  Leger: 'Léger',
  Prive: 'Privé',
  Superieure: 'Supérieure',
  GRATUIT: 'Gratuit',
  Sociéte: 'Société',
  Thies: 'Thiès',
  Kedougou: 'Kédougou',
  Sedhiou: 'Sédhiou',
};
const options = (valeurs: readonly string[]): OptionChamp[] =>
  valeurs.map((valeur) => ({ valeur, libelle: MOTS[valeur] ?? valeur }));
const parOrdreAlphabetique = (a: OptionChamp, b: OptionChamp) =>
  a.libelle.localeCompare(b.libelle, 'fr');

export interface DefinitionChamp {
  champ: ChampPermis;
  libelle: string;
  options?: OptionChamp[];
  type?: 'date' | 'number';
  indice?: string;
}

export const DEFINITIONS_PERMIS: DefinitionChamp[] = [
  {
    champ: 'numero_permis',
    libelle: 'N° de permis',
    indice: 'ex. TH-2008-004512',
  },
  {
    champ: 'type_permis',
    libelle: 'Type de permis',
    options: options(TYPE_PERMIS_VALUES).map((o) =>
      o.valeur === 'Autres' ? { ...o, libelle: 'Autres (préciser)' } : o,
    ),
  },
  { champ: 'autre_type_permis', libelle: 'Préciser le type' },
  { champ: 'date_delivrance_permis', libelle: 'Délivré le', type: 'date' },
  {
    champ: 'date_peremption_permis',
    libelle: 'Valable jusqu’au',
    type: 'date',
  },
  {
    champ: 'annees_experience',
    libelle: "Années d'expérience",
    type: 'number',
    indice: 'ex. 12',
  },
  {
    champ: 'transporteur_professionnel',
    libelle: 'Transporteur professionnel',
    options: [
      { valeur: 'oui', libelle: 'Oui' },
      { valeur: 'non', libelle: 'Non' },
    ],
  },
  { champ: 'service', libelle: 'Service', options: options(SERVICE_VALUES) },
  {
    champ: 'type_vehicule_conduit',
    libelle: 'Véhicule conduit',
    options: options(VEHICULE_VALUES),
  },
  {
    champ: 'type_instruction_suivie',
    libelle: 'Instruction suivie',
    options: options(INSTRUCTION_VALUES),
  },
  {
    champ: 'niveau_instruction',
    libelle: "Niveau d'instruction",
    options: options(NIVEAU_INSTRUCTION_VALUES),
  },
  {
    champ: 'zone_de_residence',
    libelle: 'Zone de résidence',
    options: options(REGIONS).sort(parOrdreAlphabetique),
  },
  {
    champ: 'prise_en_charge',
    libelle: 'Prise en charge',
    options: options(PRISE_EN_CHARGE_VALUES),
  },
];

/** Champs à montrer : la précision du type seulement pour « Autres ». */
export const champsVisibles = (permis: PermisSaisie): DefinitionChamp[] =>
  DEFINITIONS_PERMIS.filter(
    ({ champ }) =>
      champ !== 'autre_type_permis' || permis.type_permis === 'Autres',
  );

/** Ce que la fiche écrit pour une valeur : « Léger », « 15/06/2010 ». */
export function lirePermis(
  { champ, options: choix, type }: DefinitionChamp,
  permis: PermisSaisie,
): string {
  const valeur = permis[champ];
  if (type === 'date') return jourEnClair(valeur);
  return choix?.find((o) => o.valeur === valeur)?.libelle ?? valeur;
}

// =============================================================================
// CONVERSIONS
// =============================================================================

export function permisDepuisFiche(
  fiche: Partial<Pick<Driver, Exclude<ChampPermis, 'prise_en_charge'>>> & {
    prise_en_charge?: string | null;
  },
): PermisSaisie {
  const permis = { ...PERMIS_VIDE };
  CHAMPS_PERMIS.forEach((champ) => {
    const valeur = fiche[champ];
    if (typeof valeur === 'boolean') permis[champ] = valeur ? 'oui' : 'non';
    else if (valeur !== null && valeur !== undefined) {
      permis[champ] = String(valeur);
    }
  });
  return permis;
}

/** À n'appeler qu'après validation : les listes ne portent que leurs valeurs. */
export function permisPourApi(permis: PermisSaisie): PermisPourApi {
  return {
    ...permis,
    numero_permis: permis.numero_permis.trim(),
    autre_type_permis:
      permis.type_permis === 'Autres' ? permis.autre_type_permis.trim() : '',
    annees_experience: Number(permis.annees_experience),
    transporteur_professionnel: permis.transporteur_professionnel === 'oui',
    prise_en_charge: permis.prise_en_charge || null,
  } as PermisPourApi;
}

// =============================================================================
// CONTRÔLES
// =============================================================================

const MANQUE: Partial<Record<ChampPermis, string>> = {
  numero_permis: 'Écrivez le numéro de permis.',
  type_permis: 'Choisissez le type de permis.',
  date_delivrance_permis: 'Écrivez la date de délivrance.',
  date_peremption_permis: "Écrivez la date d'expiration.",
  annees_experience: "Écrivez le nombre d'années.",
  transporteur_professionnel: 'Répondez oui ou non.',
  service: 'Choisissez le service.',
  type_vehicule_conduit: 'Choisissez le véhicule.',
  type_instruction_suivie: "Choisissez l'instruction suivie.",
  niveau_instruction: 'Choisissez le niveau.',
  zone_de_residence: 'Choisissez la zone de résidence.',
};

export type MessagesPermis = Partial<Record<ChampPermis, string>>;

/** Mêmes refus que l'API (`driver/services.py`) : tout est exigé sauf la prise en charge. */
export function erreursPermis(
  permis: PermisSaisie,
  naissance?: string | null,
): MessagesPermis {
  const erreurs: MessagesPermis = {};
  (Object.keys(MANQUE) as ChampPermis[]).forEach((champ) => {
    if (!permis[champ].trim()) erreurs[champ] = MANQUE[champ];
  });
  if (permis.numero_permis.trim().length > 15) {
    erreurs.numero_permis = 'Le numéro tient en 15 caractères au plus.';
  }
  if (permis.type_permis === 'Autres' && !permis.autre_type_permis.trim()) {
    erreurs.autre_type_permis = 'Précisez le type de permis.';
  }
  const { date_delivrance_permis: delivre, date_peremption_permis: expire } =
    permis;
  if (delivre && naissance && delivre < naissance) {
    erreurs.date_delivrance_permis =
      "Délivré avant la naissance : l'une des deux dates est fausse.";
  }
  if (delivre && delivre > dayjs().format('YYYY-MM-DD')) {
    erreurs.date_delivrance_permis =
      "La délivrance ne peut pas être après aujourd'hui.";
  }
  if (delivre && expire && expire <= delivre) {
    erreurs.date_peremption_permis = "L'expiration doit suivre la délivrance.";
  }
  if (
    permis.annees_experience.trim() &&
    !/^\d{1,2}$/.test(permis.annees_experience.trim())
  ) {
    erreurs.annees_experience = "Écrivez un nombre d'années.";
  }
  return erreurs;
}

/** Signalé sans bloquer : permis expiré, délivré trop tôt, trop d'années. */
export function avisPermis(
  permis: PermisSaisie,
  naissance?: string | null,
): MessagesPermis {
  const avis: MessagesPermis = {};
  const { date_delivrance_permis: delivre, date_peremption_permis: expire } =
    permis;
  if (expire && expire < dayjs().format('YYYY-MM-DD')) {
    avis.date_peremption_permis = `Permis expiré le ${jourEnClair(expire)}.`;
  }
  const ageDelivrance = delivre ? ageLe(naissance, delivre) : null;
  if (ageDelivrance !== null && ageDelivrance < AGE_MINIMAL_PERMIS) {
    avis.date_delivrance_permis = `Permis délivré avant ${AGE_MINIMAL_PERMIS} ans.`;
  }
  const age = ageLe(naissance);
  if (
    age !== null &&
    permis.annees_experience &&
    Number(permis.annees_experience) > Math.max(0, age - AGE_MINIMAL_PERMIS)
  ) {
    avis.annees_experience = `Plus d'années de conduite que depuis ses ${AGE_MINIMAL_PERMIS} ans : vérifiez.`;
  }
  return avis;
}
