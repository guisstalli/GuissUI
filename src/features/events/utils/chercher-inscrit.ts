import type { Inscription } from '../types/inscription';

const simplifier = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const chiffres = (texte: string) => texte.replace(/\D/g, '');

/**
 * Nom, téléphone ou numéro d'inscription, dans un seul champ. Un numéro se
 * tape avec ou sans espaces ; un nom, dans les deux sens et sans accents.
 */
export function correspond(
  { nom, prenom, phone_number, numero_inscription }: Inscription,
  recherche: string,
): boolean {
  const cherche = simplifier(recherche).trim();
  if (!cherche) return true;
  if (/^[+\d\s.()-]+$/.test(cherche)) {
    const numero = chiffres(cherche);
    return (
      numero !== '' &&
      (chiffres(phone_number ?? '').includes(numero) ||
        chiffres(numero_inscription).includes(numero))
    );
  }
  const texte = simplifier(`${prenom} ${nom} ${numero_inscription}`);
  return cherche.split(/\s+/).every((mot) => texte.includes(mot));
}
