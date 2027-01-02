import { nomDuCompte, pourRecherche } from '@/lib/comptes';
import { aujourdhui } from '@/utils/dates-fr';

import type { Compte } from '../types/schemas';

/** Une action ou un type d'objet que l'API sait filtrer. */
export type SujetJournal<T> = { libelle: string; filtre: T };

export type Proposition<T> =
  | { cle: string; libelle: string; compte: number }
  | { cle: string; libelle: string; sujet: T };

const deux = (n: number) => String(n).padStart(2, '0');

/** « 26/10 » ou « 26/10/2026 » : un jour. Sans année, le dernier passé. */
export const lireJour = (
  texte: string,
  jour: string = aujourdhui(),
): string | null => {
  const trouve = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}))?$/.exec(
    texte.trim(),
  );
  if (!trouve) return null;
  const [, j, m, a] = trouve.map(Number);
  const dans = (annee: number) => `${annee}-${deux(m)}-${deux(j)}`;
  const anneeEnCours = Number(jour.slice(0, 4));
  const iso = trouve[3]
    ? dans(a)
    : dans(anneeEnCours) <= jour
      ? dans(anneeEnCours)
      : dans(anneeEnCours - 1);
  const date = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso)
    ? iso
    : null;
};

/** Les personnes et les actions dont le nom contient le texte. */
export const proposer = <T>(
  texte: string,
  comptes: Compte[],
  sujets: SujetJournal<T>[],
): Proposition<T>[] => {
  const cherche = pourRecherche(texte);
  if (cherche.length < 2) return [];
  const contient = (mots: string) => pourRecherche(mots).includes(cherche);
  return [
    ...comptes
      .filter(
        (compte) => contient(nomDuCompte(compte)) || contient(compte.email),
      )
      .map((compte) => ({
        cle: `compte-${compte.id}`,
        libelle: nomDuCompte(compte),
        compte: compte.id,
      })),
    ...sujets
      .filter(({ libelle }) => contient(libelle))
      .map(({ libelle, filtre }) => ({
        cle: `sujet-${libelle}`,
        libelle,
        sujet: filtre,
      })),
  ];
};
