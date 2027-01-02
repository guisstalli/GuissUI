import { getRoleLabel, type Role, ROLES } from '@/lib/authorization';

import type { SecurityAuditEvent } from '../types/schemas';

type Phrase = {
  /** Ce qu'on peut chercher. */
  nom: string;
  /** La personne a agi pour elle-même. */
  seul: string;
  /** Une autre personne a agi sur son compte. */
  sur?: (cible: string) => string;
};

const PHRASES: Record<string, Phrase> = {
  REGISTER: { nom: 'Inscription', seul: 'a créé son compte' },
  EMAIL_VERIFIED: {
    nom: 'Adresse confirmée',
    seul: 'a confirmé son adresse e-mail',
  },
  LOGIN: { nom: 'Connexion', seul: 'a ouvert une session' },
  LOGIN_FAILED: {
    nom: 'Échec de connexion',
    seul: "n'a pas pu se connecter",
  },
  LOGOUT: { nom: 'Déconnexion', seul: 'a fermé sa session' },
  PWD_RESET_REQUEST: {
    nom: 'Lien de mot de passe',
    seul: 'a demandé un lien de mot de passe',
    sur: (cible) => `a envoyé un lien de mot de passe à ${cible}`,
  },
  PWD_RESET_CONFIRM: {
    nom: 'Nouveau mot de passe',
    seul: 'a choisi un nouveau mot de passe',
  },
  PWD_CHANGED: {
    nom: 'Mot de passe changé',
    seul: 'a changé son mot de passe',
  },
  EMAIL_CHANGE_REQUEST: {
    nom: "Changement d'adresse demandé",
    seul: "a demandé à changer d'adresse e-mail",
    sur: (cible) => `a demandé à changer l'adresse e-mail de ${cible}`,
  },
  EMAIL_CHANGE_CONFIRM: {
    nom: 'Adresse changée',
    seul: "a changé d'adresse e-mail",
  },
  EMAIL_CHANGE_REVERTED: {
    nom: "Changement d'adresse annulé",
    seul: "a annulé son changement d'adresse e-mail",
  },
  ACCOUNT_ACTIVATED: {
    nom: 'Compte réactivé',
    seul: 'a un compte de nouveau actif',
    sur: (cible) => `a réactivé le compte de ${cible}`,
  },
  ACCOUNT_DEACTIVATED: {
    nom: 'Compte désactivé',
    seul: 'a un compte désactivé',
    sur: (cible) => `a désactivé le compte de ${cible}`,
  },
  ACCOUNT_SOFT_DELETED: {
    nom: 'Compte supprimé',
    seul: 'a un compte supprimé',
    sur: (cible) => `a supprimé le compte de ${cible}`,
  },
  ACCOUNT_HARD_DELETED: {
    nom: 'Compte supprimé pour de bon',
    seul: 'a un compte supprimé pour de bon',
    sur: () => 'a supprimé un compte pour de bon',
  },
  ADMIN_CREATED: {
    nom: 'Compte créé',
    seul: 'a un nouveau compte',
    sur: (cible) => `a créé le compte de ${cible}`,
  },
  PROFILE_UPDATED: {
    nom: 'Fiche modifiée',
    seul: 'a modifié sa fiche',
    sur: (cible) => `a modifié la fiche de ${cible}`,
  },
  APP_ACCESS_CHANGED: {
    nom: 'Accès à une application',
    seul: 'a un nouvel accès à une application',
    sur: (cible) => `a changé l'accès de ${cible} à une application`,
  },
  SECOND_FACTOR_RESET: {
    nom: 'Code de connexion remis à zéro',
    seul: 'a remis à zéro son code de connexion',
    sur: (cible) => `a remis à zéro le code de connexion de ${cible}`,
  },
  SESSIONS_REVOKED: {
    nom: 'Sessions fermées',
    seul: 'a fermé toutes ses sessions',
    sur: (cible) => `a fermé les sessions de ${cible}`,
  },
  SHARE_LINK_CREATE: {
    nom: 'Partage',
    seul: 'a créé un lien de partage',
  },
  REPORT_DELIVERED: { nom: 'Rapport diffusé', seul: 'a diffusé un rapport IA' },
  ACCESS_DENIED: {
    nom: 'Accès refusé',
    seul: "n'a pas eu accès à ce qui était demandé",
  },
  ROLE_CHANGED: {
    nom: 'Rôle changé',
    seul: 'a un nouveau rôle',
    sur: (cible) => `a changé le rôle de ${cible}`,
  },
  PATIENT_DELETE: {
    nom: 'Patient supprimé',
    seul: 'a supprimé un patient',
    sur: () => 'a supprimé un patient',
  },
  KEYCLOAK_PROVISIONED: {
    nom: 'Compte unique créé',
    seul: 'a reçu son compte unique',
  },
  KEYCLOAK_DEPROVISIONED: {
    nom: 'Compte unique supprimé',
    seul: "n'a plus de compte unique",
  },
  KEYCLOAK_SYNC_FAILED: {
    nom: 'Compte unique non mis à jour',
    seul: "a un compte unique qui n'a pas pu être mis à jour",
  },
  AI_SQL_QUERY: {
    nom: "Recherche de l'assistant",
    seul: "a fait chercher l'assistant dans les données",
  },
};

export const SUJETS_SECURITE = Object.entries(PHRASES).map(
  ([code, { nom }]) => ({ libelle: nom, filtre: code }),
);

const texteDe = (valeur: unknown): string | undefined =>
  typeof valeur === 'string' && valeur !== '' ? valeur : undefined;

/**
 * Adresse de la personne qui a agi sur le compte d'une autre. L'événement est
 * rangé au nom du compte touché ; l'auteur est dans les détails.
 */
export const emailDeLAuteur = ({
  metadata,
}: SecurityAuditEvent): string | undefined =>
  texteDe(metadata?.performed_by) ??
  texteDe(metadata?.created_by) ??
  texteDe(metadata?.deleted_by);

const roleEnClair = (role: unknown) =>
  typeof role === 'string' && role in ROLES
    ? getRoleLabel(role as Role)
    : String(role);

/** La phrase, sans la personne qui agit. `cible` : compte touché, si autre. */
export const phraseDeSecurite = (
  evenement: SecurityAuditEvent,
  cible: string | undefined,
): string => {
  const { event, event_display, metadata } = evenement;
  const phrase = PHRASES[event];
  if (!phrase) return `: ${event_display}`;
  const base =
    cible !== undefined && phrase.sur ? phrase.sur(cible) : phrase.seul;
  if (event === 'ROLE_CHANGED' && metadata?.ancien && metadata?.nouveau) {
    return `${base} : ${roleEnClair(metadata.ancien)}, puis ${roleEnClair(metadata.nouveau)}`;
  }
  const essaye = texteDe(metadata?.email_attempted);
  return event === 'LOGIN_FAILED' && essaye ? `${base} (${essaye})` : base;
};

const NOMS: Record<string, string> = {
  performed_by: 'Fait par',
  created_by: 'Créé par',
  deleted_by: 'Supprimé par',
  email_attempted: 'Adresse essayée',
  path: 'Adresse demandée',
  method: 'Méthode',
  ancien: 'Ancien rôle',
  nouveau: 'Nouveau rôle',
  application: 'Application',
  acces: 'Accès donné',
  sites: 'Sites',
};

/** Les détails de l'événement, un par ligne. */
export const detailsDeSecurite = (
  metadata: Record<string, unknown> | null,
): { libelle: string; valeur: string }[] =>
  Object.entries(metadata ?? {})
    .filter(([, valeur]) => valeur !== null && valeur !== '')
    .map(([cle, valeur]) => ({
      libelle: NOMS[cle] ?? cle,
      valeur:
        cle === 'ancien' || cle === 'nouveau'
          ? roleEnClair(valeur)
          : typeof valeur === 'object'
            ? JSON.stringify(valeur)
            : String(valeur),
    }));

/** Échecs de connexion qui se suivent sur la même adresse : une seule ligne. */
export const regrouperEchecs = (
  evenements: SecurityAuditEvent[],
): SecurityAuditEvent[][] =>
  evenements.reduce<SecurityAuditEvent[][]>((groupes, evenement) => {
    const dernier = groupes.at(-1);
    const precedent = dernier?.[0];
    if (
      dernier &&
      precedent?.event === 'LOGIN_FAILED' &&
      evenement.event === 'LOGIN_FAILED' &&
      texteDe(evenement.metadata?.email_attempted) !== undefined &&
      precedent.metadata?.email_attempted ===
        evenement.metadata?.email_attempted
    ) {
      dernier.push(evenement);
      return groupes;
    }
    return [...groupes, [evenement]];
  }, []);
