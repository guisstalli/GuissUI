const QUOTA =
  'Limite de questions atteinte (30 par heure). Réessayez dans quelques minutes.';
const GENERIQUE =
  "L'assistant n'a pas pu répondre. Réessayez dans quelques minutes.";

/** Le serveur explique ses refus (budget, limite) : son message passe tel quel. */
export function messageDEchec(erreur: unknown): string {
  if (!(erreur instanceof Error)) return GENERIQUE;
  const { status, business } = erreur as {
    status?: number;
    business?: boolean;
  };
  if (erreur.message && (business || status === 400)) return erreur.message;
  return status === 429 ? QUOTA : GENERIQUE;
}
