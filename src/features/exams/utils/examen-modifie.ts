import { z } from 'zod';

const ErreurExamenModifieSchema = z.object({
  code: z.literal('examen_modifie'),
  detail: z.string().optional(),
  version: z.string().optional(),
});

type ErreurApi = { status?: number; data?: unknown; message?: string };

const estErreurApi = (erreur: unknown): erreur is ErreurApi =>
  typeof erreur === 'object' && erreur !== null;

/** Vrai si l'API refuse l'écriture parce que l'examen a changé entre-temps (409). */
export function estExamenModifie(erreur: unknown): boolean {
  return (
    estErreurApi(erreur) &&
    erreur.status === 409 &&
    ErreurExamenModifieSchema.safeParse(erreur.data).success
  );
}

/** Message d'un 409 d'une autre nature : celui du serveur dit quoi faire. */
export function messageEnregistrementImpossible(
  erreur: unknown,
  parDefaut: string,
): string {
  return estErreurApi(erreur) && erreur.status === 409 && erreur.message
    ? erreur.message
    : parDefaut;
}

/**
 * Options d'une écriture d'examen. Sans version (ancienne API), rien ne change.
 * Avec elle, le 409 est rendu à l'écran, qui propose un choix, au lieu d'un toast.
 */
export const optionsVersion = (version?: string) =>
  version === undefined
    ? {}
    : { headers: { 'If-Match': version }, silentStatusCodes: [409] };
