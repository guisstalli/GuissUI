import { entierPositif } from './delais';

/** Réglages du renouvellement de session, lus par le SERVEUR Next.js à l'exécution. */
export const REGLAGES_SESSION = {
  /** Délai maximal d'un appel d'authentification vers l'API. */
  DELAI_MS: entierPositif(process.env.AUTH_DELAI_MS, 10_000),
  /** Essais par demande quand l'API ne répond pas. */
  ESSAIS_MAX: entierPositif(process.env.AUTH_ESSAIS_MAX, 3),
  /** Attente avant le deuxième essai ; elle double à chaque fois. */
  ATTENTE_INITIALE_MS: entierPositif(process.env.AUTH_ATTENTE_INITIALE_MS, 300),
  /** Attente la plus longue pendant une demande ; au-delà, on rend la main. */
  ATTENTE_MAX_MS: entierPositif(process.env.AUTH_ATTENTE_MAX_MS, 2_000),
  /** Renouveler tant de secondes avant l'expiration du jeton d'accès. */
  MARGE_S: entierPositif(process.env.AUTH_MARGE_S, 120),
  /** Durée pendant laquelle un ancien cookie retrouve le résultat déjà obtenu. */
  MEMOIRE_S: entierPositif(process.env.AUTH_MEMOIRE_S, 600),
} as const;
