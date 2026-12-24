const TROP_DE_DEMANDES = 429;

export interface RefusServeur {
  message: string;
  /** Le même envoi peut passer plus tard. */
  reessayable: boolean;
}

/**
 * La raison donnée par le serveur quand il a REFUSÉ, ou `null` quand on ne sait
 * pas ce qu'il a fait : réseau coupé, délai dépassé, panne. Dans ce second cas,
 * l'action a peut-être abouti : ne jamais affirmer qu'elle n'a rien changé.
 */
export function refusServeur(erreur: unknown): RefusServeur | null {
  if (!(erreur instanceof Error)) return null;
  const { status } = erreur as Error & { status?: number };
  if (!status || status < 400 || status >= 500) return null;
  return {
    message: erreur.message,
    reessayable: status === TROP_DE_DEMANDES,
  };
}
