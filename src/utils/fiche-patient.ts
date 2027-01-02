import dayjs from 'dayjs';

/** Un conducteur est un patient : son type l'emporte sur « adulte ». */
export type TypePatient = 'adulte' | 'enfant' | 'conducteur';

export const LIBELLE_TYPE: Record<TypePatient, string> = {
  adulte: 'Adulte',
  enfant: 'Enfant',
  conducteur: 'Conducteur',
};

export const SEXES = [
  { valeur: 'F', libelle: 'Femme' },
  { valeur: 'H', libelle: 'Homme' },
  { valeur: 'A', libelle: 'Anonyme' },
] as const;

/** Âge à partir duquel l'API attend un examen adulte (`ADULT_MIN_AGE`). */
export const AGE_FORMULAIRE_ADULTE = 16;
/** Âge minimal du permis, réglage `age_minimal_permis` de l'API (C31). */
export const AGE_MINIMAL_PERMIS = 18;

export function typePatient({
  is_adult,
  has_driver,
}: {
  is_adult: boolean;
  has_driver?: boolean;
}): TypePatient {
  if (has_driver) return 'conducteur';
  return is_adult ? 'adulte' : 'enfant';
}

/** « Awa Marie Essai » devient « AE ». */
export function initiales(nom: string): string {
  const mots = nom.trim().split(/\s+/).filter(Boolean);
  const retenus = mots.length > 1 ? [mots[0], mots[mots.length - 1]] : mots;
  return retenus.map((mot) => mot.charAt(0).toUpperCase()).join('');
}

function chiffresLocaux(numero: string | null | undefined): string {
  const chiffres = (numero ?? '').replace(/\D/g, '');
  return chiffres.length === 12 && chiffres.startsWith('221')
    ? chiffres.slice(3)
    : chiffres;
}

/** « 77 … 67 » : de quoi reconnaître un numéro dans une liste, pas l'appeler. */
export function masquerTelephone(numero: string | null | undefined): string {
  const chiffres = chiffresLocaux(numero);
  return chiffres.length < 4
    ? 'Non renseigné'
    : `${chiffres.slice(0, 2)} … ${chiffres.slice(-2)}`;
}

/** « 77 123 45 67 » pour un numéro sénégalais, tel quel pour les autres. */
export function ecrireTelephone(numero: string | null | undefined): string {
  const chiffres = chiffresLocaux(numero);
  return chiffres.length === 9
    ? chiffres.replace(/^(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4')
    : (numero ?? '');
}

/** Âge révolu à une date donnée, ou `null` si la naissance n'est pas lisible. */
export function ageLe(
  naissance: string | null | undefined,
  jour: string | Date = new Date(),
): number | null {
  const date = dayjs(naissance || null);
  return date.isValid() ? dayjs(jour).diff(date, 'year') : null;
}

const ACCORD_NE: Record<string, string> = { F: 'née', H: 'né' };

/** « 41 ans », ou « Environ 40 ans (né vers 1986) » si la date est estimée. */
export function texteAge(patient: {
  age: number;
  sex: string;
  date_de_naissance: string;
  date_naissance_approximative?: boolean;
}): string {
  if (!patient.date_naissance_approximative) return `${patient.age} ans`;
  return `Environ ${patient.age} ans (${ACCORD_NE[patient.sex] ?? 'né(e)'} vers ${patient.date_de_naissance.slice(0, 4)})`;
}

export const jourEnClair = (iso: string | null | undefined): string =>
  iso ? dayjs(iso).format('DD/MM/YYYY') : '';
