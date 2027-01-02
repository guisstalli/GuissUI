/**
 * Écriture des effectifs. Une valeur de 1 à `plancher - 1` s'écrit « < 10 » et
 * ne se dessine pas ; un pourcentage n'est donné que sur un effectif suffisant.
 */
export const estMasque = (n: number, plancher: number): boolean =>
  n > 0 && n < plancher;

export const ecrire = (n: number, plancher: number): string =>
  estMasque(n, plancher) ? `< ${plancher}` : n.toLocaleString('fr-FR');

/** « 12 sur 293 ». Sous le plancher, l'effectif seul : « < 10 ». */
export const surTotal = (n: number, total: number, plancher: number): string =>
  total < plancher
    ? ecrire(total, plancher)
    : `${ecrire(n, plancher)} sur ${ecrire(total, plancher)}`;

/** `null` quand l'effectif ne permet pas un pourcentage honnête. */
export const part = (
  n: number,
  total: number,
  plancher: number,
): string | null =>
  total === 0 || total < plancher || estMasque(n, plancher)
    ? null
    : `${Math.round((100 * n) / total)} %`;

/** « −0,75 » : virgule et vrai signe moins. */
export const decimale = (
  valeur: number | null | undefined,
  chiffres = 1,
): string =>
  valeur == null
    ? '—'
    : valeur
        .toLocaleString('fr-FR', { maximumFractionDigits: chiffres })
        .replace('-', '−');

/** L'API rend certains effectifs en pourcentage : l'effectif, à l'unité près. */
export const effectifDepuisPart = (
  pourcentage: number | null,
  total: number,
): number | null =>
  pourcentage === null ? null : Math.round((pourcentage * total) / 100);
