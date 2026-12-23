/** L'appel n'a pas abouti dans le délai réglé (cf. `config/delais.ts`). */
export class DelaiDepasseError extends Error {
  constructor(delaiMs: number) {
    super(
      `Le serveur n'a pas répondu en ${Math.max(1, Math.round(delaiMs / 1000))} s. Vérifiez la connexion, puis réessayez.`,
    );
    this.name = 'DelaiDepasseError';
  }
}

/**
 * Exécute `operation` avec un délai maximal, lecture du corps comprise.
 *
 * Un arrêt demandé par l'appelant reste une `AbortError` : il ne doit pas être
 * annoncé comme une panne. `AbortSignal.any` ferait la même chose mais manque
 * aux navigateurs un peu anciens des tablettes.
 */
export async function avecDelai<T>(
  delaiMs: number,
  operation: (signal: AbortSignal) => Promise<T>,
  signalAppelant?: AbortSignal,
): Promise<T> {
  const controleur = new AbortController();
  const relayer = () => controleur.abort();
  if (signalAppelant?.aborted) relayer();
  signalAppelant?.addEventListener('abort', relayer, { once: true });

  let minuterie: ReturnType<typeof setTimeout> | undefined;
  const echeance = new Promise<never>((_, rejeter) => {
    minuterie = setTimeout(() => {
      rejeter(new DelaiDepasseError(delaiMs));
      controleur.abort();
    }, delaiMs);
  });

  try {
    return await Promise.race([operation(controleur.signal), echeance]);
  } finally {
    clearTimeout(minuterie);
    signalAppelant?.removeEventListener('abort', relayer);
  }
}
