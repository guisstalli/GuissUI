/**
 * Annonce d'une écriture qui n'a pas abouti. Sans réponse, ou avec une panne du
 * serveur, elle a peut-être été faite : dire « rien n'a changé » serait faux.
 */
export function annonceEchec(
  erreur: unknown,
  {
    titre,
    refus,
    peutEtre,
  }: {
    /** Titre d'un refus certain. */
    titre: string;
    refus: string;
    /** Ce qui a pu se faire, et où le vérifier. */
    peutEtre: string;
  },
) {
  const { status } = (erreur ?? {}) as { status?: number };
  return status === undefined || status >= 500
    ? {
        type: 'error' as const,
        title: 'Pas de réponse du serveur',
        message: `${peutEtre} avant de recommencer.`,
      }
    : { type: 'error' as const, title: titre, message: refus };
}
