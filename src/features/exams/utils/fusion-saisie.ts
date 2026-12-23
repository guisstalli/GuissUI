/**
 * Fusion entre la saisie en cours et les données du serveur, champ par champ.
 *
 * On ne s'appuie pas sur `dirtyFields` de react-hook-form : plusieurs effets
 * des formulaires vident un champ dépendant sans le marquer modifié. On compare
 * donc trois valeurs : la dernière valeur connue du serveur (`base`), celle du
 * formulaire (`courant`) et celle qui vient d'arriver (`serveur`).
 */
export type Valeurs = Record<string, unknown>;

/**
 * Champs du formulaire jamais envoyés (ou jamais rendus) par l'API : les
 * comparer ferait croire à une modification impossible à enregistrer.
 */
const CHAMPS_LOCAUX = new Set([
  'ttt_hypotonisant',
  'ttt_hypotonisant_value',
  'image',
  'images',
  'ptosis_modifie',
]);

const estVide = (valeur: unknown): boolean =>
  valeur === null ||
  valeur === undefined ||
  valeur === '' ||
  Number.isNaN(valeur) ||
  (Array.isArray(valeur) && valeur.length === 0);

const estNumerique = (valeur: string): boolean =>
  valeur.trim() !== '' && !Number.isNaN(Number(valeur));

/**
 * Égalité de deux valeurs de champ. Vide, `null`, absent et liste vide se
 * valent ; `false` ne vaut PAS vide (la cycloplégie a trois états).
 */
export function memeValeur(a: unknown, b: unknown): boolean {
  if (estVide(a) || estVide(b)) return estVide(a) && estVide(b);
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => memeValeur(v, b[i]));
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const [gauche, droite] = [a as Valeurs, b as Valeurs];
    return clesDe(gauche, droite).every((cle) =>
      memeValeur(gauche[cle], droite[cle]),
    );
  }
  if (typeof a === 'number' && typeof b === 'string') {
    return estNumerique(b) && Number(b) === a;
  }
  if (typeof a === 'string' && typeof b === 'number') return memeValeur(b, a);
  return a === b;
}

function clesDe(...objets: (Valeurs | undefined)[]): string[] {
  const toutes = objets.flatMap((objet) => Object.keys(objet ?? {}));
  return Array.from(new Set(toutes)).filter((cle) => !CHAMPS_LOCAUX.has(cle));
}

/** Champs dont la valeur du formulaire diffère de la dernière connue du serveur. */
export function champsModifies(base: Valeurs, courant: Valeurs): string[] {
  return clesDe(base, courant).filter(
    (cle) => !memeValeur(base[cle], courant[cle]),
  );
}

export interface ResultatFusion {
  /** Champs à mettre à jour dans le formulaire (non modifiés par l'utilisateur). */
  aMettreAJour: Valeurs;
  /** Champs modifiés des deux côtés, avec des valeurs différentes. */
  enConflit: string[];
}

export function fusionnerBloc(
  base: Valeurs,
  courant: Valeurs,
  serveur: Valeurs,
): ResultatFusion {
  const aMettreAJour: Valeurs = {};
  const enConflit: string[] = [];
  for (const cle of clesDe(base, courant, serveur)) {
    if (memeValeur(serveur[cle], courant[cle])) continue;
    if (memeValeur(courant[cle], base[cle])) {
      aMettreAJour[cle] = serveur[cle] ?? null;
    } else if (!memeValeur(serveur[cle], base[cle])) {
      enConflit.push(cle);
    }
  }
  return { aMettreAJour, enConflit };
}
