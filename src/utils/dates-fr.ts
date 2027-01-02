/**
 * Dates « AAAA-MM-JJ » des pages publiques, écrites en français.
 *
 * Tout est calculé en UTC : le Sénégal y vit toute l'année, et une date sans
 * heure ne change alors jamais de jour selon le téléphone du visiteur.
 */
const FUSEAU = 'UTC';

function lireDate(iso: string): Date | null {
  const [annee, mois, jour] = iso.split('-').map(Number);
  if (!annee || !mois || !jour) return null;
  return new Date(Date.UTC(annee, mois - 1, jour, 12));
}

function ecrire(date: Date, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('fr-FR', {
    ...options,
    timeZone: FUSEAU,
  }).format(date);
}

const versIso = (date: Date) => date.toISOString().slice(0, 10);

const quantieme = (date: Date) =>
  date.getUTCDate() === 1 ? '1er' : String(date.getUTCDate());

export const enMajuscule = (texte: string) =>
  texte.charAt(0).toUpperCase() + texte.slice(1);

/** « samedi 16 janvier », avec l'année si demandée. */
export function dateLongue(iso: string, { annee = false } = {}): string {
  const date = lireDate(iso);
  if (!date) return '';
  const morceaux = [
    ecrire(date, { weekday: 'long' }),
    quantieme(date),
    ecrire(date, { month: 'long' }),
  ];
  return [...morceaux, ...(annee ? [String(date.getUTCFullYear())] : [])].join(
    ' ',
  );
}

/** « janvier 2027 ». */
export function moisEtAnnee(iso: string): string {
  const date = lireDate(iso);
  return date ? ecrire(date, { month: 'long', year: 'numeric' }) : '';
}

/** « mar. » et « 5 », pour la grille de la semaine. */
export function jourCourt(iso: string): { nom: string; numero: string } {
  const date = lireDate(iso);
  if (!date) return { nom: '', numero: '' };
  return {
    nom: ecrire(date, { weekday: 'short' }),
    numero: String(date.getUTCDate()),
  };
}

/** « oct. », pour la pastille d'une date. */
export function moisCourt(iso: string): string {
  const date = lireDate(iso);
  return date ? ecrire(date, { month: 'short' }) : '';
}

export function nomDuJour(iso: string): string {
  const date = lireDate(iso);
  return date ? ecrire(date, { weekday: 'long' }) : '';
}

export function plusJours(iso: string, nombre: number): string {
  const date = lireDate(iso);
  if (!date) return iso;
  date.setUTCDate(date.getUTCDate() + nombre);
  return versIso(date);
}

export function lundiDeLaSemaine(iso: string): string {
  const date = lireDate(iso);
  if (!date) return iso;
  return plusJours(iso, -((date.getUTCDay() + 6) % 7));
}

/** « 4 au 8 janvier », ou « 28 décembre au 1er janvier ». */
export function libelleSemaine(debutIso: string, finIso: string): string {
  const debut = lireDate(debutIso);
  const fin = lireDate(finIso);
  if (!debut || !fin) return '';
  const mois = (date: Date) => ecrire(date, { month: 'long' });
  const depart =
    mois(debut) === mois(fin)
      ? quantieme(debut)
      : `${quantieme(debut)} ${mois(debut)}`;
  return `${depart} au ${quantieme(fin)} ${mois(fin)}`;
}

export const aujourdhui = () => versIso(new Date());
