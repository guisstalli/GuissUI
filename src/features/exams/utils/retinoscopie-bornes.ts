/**
 * Bornes de saisie des mesures de réfraction, en dioptries.
 *
 * L'AUTORITÉ est le serveur : `GET /depistage/bornes-saisie/` (registre de
 * réglages, modifiable sans déploiement, lisible par tout compte de saisie).
 * Les constantes ci-dessous ne sont qu'un REPLI, utilisé tant que l'API n'a pas
 * répondu ou si elle est indisponible. Le serveur refuse de toute façon tout
 * dépassement.
 *
 * Le schéma Zod étant construit une fois, il lit les bornes courantes ici
 * (`bornesCourantes`) ; le hook `useBornesSaisie` les met à jour.
 */
export interface Borne {
  min: number;
  max: number;
}

export interface BornesSaisie {
  /** Les focales de rétinoscopie : horizontale et verticale, standard et cycloplégique. */
  retinoscopie_focale: Borne;
  /** Sphère de la réfraction subjective et de la correction prescrite. */
  sphere_prescrite: Borne;
}

/** Repli : PRE-3 (−20 / +15 D) pour les focales, ±30 D pour la sphère prescrite. */
export const BORNES_SAISIE_REPLI: BornesSaisie = {
  retinoscopie_focale: { min: -20, max: 15 },
  sphere_prescrite: { min: -30, max: 30 },
};

let courantes: BornesSaisie = BORNES_SAISIE_REPLI;

export const bornesCourantes = (): BornesSaisie => courantes;

export const definirBornesCourantes = (bornes: BornesSaisie): void => {
  courantes = bornes;
};

const signe = (n: number): string => (n > 0 ? `+${n}` : String(n));

export const messageBornesRetinoscopie = (b: Borne): string =>
  `Une focale de rétinoscopie doit être comprise entre ${signe(b.min)} et ${signe(b.max)} D`;

export const messageBornesSphere = (b: Borne): string =>
  `La sphère doit être comprise entre ${signe(b.min)} et ${signe(b.max)} D`;
