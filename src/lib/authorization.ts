import { paths } from '@/config/paths';

import { AuthUser } from './auth';

// =============================================================================
// ROLES — must match GuissAPI UserRoles enum exactly
// =============================================================================

export const ROLES = {
  ADMIN: 'ADMIN',
  STAFF: 'STAFF',
  DOCTEUR: 'DOCTEUR',
  TECHNICIEN: 'TECHNICIEN',
  DATA_ENTRY: 'DATA_ENTRY',
  SUPERUSER: 'SUPERUSER',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

/**
 * Préfixes de l'espace réservé au rôle ADMIN.
 *
 * ADMIN est un rôle TECHNIQUE : comptes, permissions et supervision, sans accès
 * aux dossiers patients. Il est donc absent de INTERNAL_APP_ROLES ci-dessous —
 * mais l'administration reste son domaine. Sans cette liste, les deux gardes
 * (middleware et InternalAppGuard) le renvoyaient vers /unauthorized sur TOUTES
 * les routes, y compris les cinq pages d'administration bâties pour lui.
 */
export const ADMIN_AREA_PREFIXES = [
  '/administration',
  '/admin',
  '/parametres',
  '/sites',
  // « Signaler à… » est ouvert à l'ADMIN (capacité quality.signal) : il lit et
  // émet des signalements sans toucher à aucun dossier.
  '/signalements',
  // P6 (15/12) : l'ADMIN LIT les rendez-vous (noms compris) et règle l'agenda,
  // sans en gérer aucun ni toucher à la facturation.
  '/gestion/rendez-vous',
  // Chacun lit ses propres notifications. La liste « À appeler » et les envois
  // y demandent en plus la capacité notifications.appels.
  '/notifications',
  // Chacun gère son propre compte ; c'est aussi là qu'on se déconnecte.
  '/profil',
] as const;

/**
 * Le chemin appartient-il à l'espace d'administration ?
 *
 * Compare sur une frontière de segment : `/administration-secret` ne doit pas
 * passer parce qu'il commence par `/administration`.
 */
export function isAdminAreaPath(pathname: string): boolean {
  return ADMIN_AREA_PREFIXES.some(
    (prefixe) => pathname === prefixe || pathname.startsWith(`${prefixe}/`),
  );
}

/**
 * Préfixes fermés à l'agent de saisie (DATA_ENTRY), avec le droit qui lui
 * manque pour que la page de refus puisse le nommer.
 *
 * P27 (15/12) : ni rendez-vous ni facturation. P27 ter, décision 36 (16/12) :
 * ni événements ni assistant IA. Le menu les masque déjà ; cette liste ferme
 * AUSSI l'adresse tapée à la main, comme le serveur refuse l'appel. Le
 * middleware et InternalAppGuard lisent la même fonction : ils ne doivent pas
 * diverger.
 */
const SAISIE_BLOCKED: Record<string, string> = {
  '/gestion/rendez-vous': 'appointments.read',
  '/gestion/evenements': 'events.gestion',
  '/gestion': 'events.gestion',
  '/facturation': 'billing.view',
  '/configuration/prestations': 'billing.view',
  '/assistant-ia': 'ai.chat.access',
  '/rapports-ia': 'ai.reports.view',
};

export const SAISIE_BLOCKED_PREFIXES = Object.keys(SAISIE_BLOCKED);

/**
 * Le droit qui manque à ce rôle pour ouvrir ce chemin, ou `undefined` si rien
 * ne le ferme (frontière de segment, comme `isAdminAreaPath`).
 */
export function droitManquant(
  role: string | undefined,
  pathname: string,
): string | undefined {
  if (role !== ROLES.DATA_ENTRY) return undefined;
  const prefixe = SAISIE_BLOCKED_PREFIXES.find(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  return prefixe && SAISIE_BLOCKED[prefixe];
}

/** Ce chemin est-il fermé à ce rôle ? */
export function isPathBlockedForRole(
  role: string | undefined,
  pathname: string,
): boolean {
  return droitManquant(role, pathname) !== undefined;
}

/** Rôles autorisés pour l'application interne (tout sauf ADMIN) */
export const INTERNAL_APP_ROLES: Role[] = [
  ROLES.STAFF,
  ROLES.DOCTEUR,
  ROLES.TECHNICIEN,
  ROLES.DATA_ENTRY,
  ROLES.SUPERUSER,
];

// =============================================================================
// ACCUEIL DU RÔLE
// =============================================================================

export type Accueil = { href: string; retour: string };

const TABLEAU_DE_BORD: Accueil = {
  href: paths.dashboard.getHref(),
  retour: 'Retour au tableau de bord',
};
const MA_JOURNEE: Accueil = {
  href: paths.maJournee.getHref(),
  retour: 'Retour à ma journée',
};
const VUE_D_ENSEMBLE: Accueil = {
  href: paths.administration.dashboard.getHref(),
  retour: "Retour à la vue d'ensemble",
};

/**
 * Page sur laquelle chaque rôle arrive, et où le ramènent un refus, une page
 * introuvable ou le logo. Seule source : ne pas écrire cette adresse ailleurs.
 */
export function accueilDuRole(role: string | undefined): Accueil {
  switch (role) {
    case ROLES.ADMIN:
    case ROLES.SUPERUSER:
      return VUE_D_ENSEMBLE;
    case ROLES.TECHNICIEN:
    case ROLES.DATA_ENTRY:
      return MA_JOURNEE;
    default:
      return TABLEAU_DE_BORD;
  }
}

/** Sortie d'un examen : « Ma journée » sur le terrain, sinon la fiche du patient. */
export const retourDepuisExamen = (
  role: string | undefined,
  hrefPatient: string,
): { href: string; texte: string } =>
  accueilDuRole(role).href === MA_JOURNEE.href
    ? { href: MA_JOURNEE.href, texte: 'Retour à ma journée' }
    : { href: hrefPatient, texte: 'Retour au patient' };

/**
 * Le tableau de bord n'est plus l'écran de ce rôle : un ancien lien ou un
 * favori doit mener à « Ma journée ».
 */
export function estAncienAccueil(
  role: string | undefined,
  pathname: string,
): boolean {
  return (
    pathname === TABLEAU_DE_BORD.href &&
    accueilDuRole(role).href === MA_JOURNEE.href
  );
}

// =============================================================================
// PERMISSIONS
// =============================================================================

export const PERMISSIONS = {
  // Patients
  'patients:view': 'Voir la liste des patients',
  'patients:create': 'Créer un patient',
  'patients:edit': 'Modifier un patient',
  'patients:delete': 'Supprimer un patient (soft-delete)',
  'patients:hard-delete': 'Supprimer définitivement un patient',
  'patients:restore': 'Restaurer un patient supprimé',
  'patients:view-deleted': 'Voir les patients supprimés',
  'patients:bulk-import': 'Importer des patients en masse',

  // Antécédents
  'antecedents:view': 'Voir les antécédents',
  'antecedents:edit': 'Modifier les antécédents',

  // Examens - Général
  'exams:view': 'Voir les examens',
  'exams:create': 'Créer un examen',
  'exams:delete': 'Supprimer un examen',
  // Miroir de la garde de rôle `access.personnel` (le technicien en est exclu)
  'exams:edit-site': "Corriger le site d'un examen",

  // Examens - Données Techniques
  'exams:technical:view': 'Voir les données techniques',
  'exams:technical:edit': 'Modifier les données techniques',

  // Examens - Données Cliniques
  'exams:clinical:view': 'Voir les données cliniques',
  'exams:clinical:edit': 'Modifier les données cliniques',

  // Examens - Finalisation
  'exams:complete': 'Finaliser un examen',

  // Pièces jointes
  'attachments:view': 'Voir les pièces jointes',
  'attachments:upload': 'Uploader des pièces jointes',
  'attachments:delete': 'Supprimer des pièces jointes',

  // Consultations
  'consultations:view': 'Voir les consultations',
  'consultations:create': 'Créer une consultation',
  'consultations:edit': 'Modifier une consultation',
  'consultations:cancel': 'Annuler une consultation',

  // Rendez-vous
  'appointments:view': 'Voir les rendez-vous',
  'appointments:create': 'Créer un rendez-vous',
  'appointments:edit': 'Modifier un rendez-vous',
  'appointments:cancel': 'Annuler un rendez-vous',

  // Événements (miroir de la garde de rôle `events.gestion`)
  'events:view': 'Voir les événements',

  // Qualité des données (miroir de la garde de rôle `access.dossier`)
  'quality:view': 'Voir la qualité des données',

  // Planning
  'planning:view': 'Voir le planning',

  // Analytics
  'analytics:view': 'Voir les analytics',

  // IA — assistant analytique + rapports. Rapports : médecin et super-utilisateur (P16)
  'ai-reports:view': 'Voir les rapports IA',
  'ai-reports:generate': 'Poser une question IA et générer des rapports',
  'ai-reports:approve': 'Approuver ou rejeter un rapport IA',
  'ai-reports:deliver': 'Diffuser un rapport IA approuvé',

  // Reports
  'reports:view': 'Voir les rapports',
  'reports:export': 'Exporter les rapports',

  // Dossier Patient
  'patient-records:view': 'Voir les dossiers patients',

  // Partage de dossier (lien public à token — staff DOCTEUR/ADMIN côté API)
  'records:share': "Partager le dossier d'un examen (lien public)",

  // Sites
  'sites:view': 'Voir les sites',
  'sites:create': 'Créer un site',
  'sites:edit': 'Modifier un site',
  // Paramètres de la plateforme (facturation, clinique, médicaments).
  // Calqué sur le backend : lecture large, écriture réservée à IsAnyAdmin.
  // Sans ce découpage, l'écran était gaté sur `sites:view` — un STAFF ou un
  // DOCTEUR pouvait modifier un formulaire et n'obtenait qu'un 403
  // à l'enregistrement.
  'settings:view': 'Consulter les paramètres de la plateforme',
  'settings:manage': 'Modifier les paramètres de la plateforme',

  // L'endpoint DELETE ne supprime pas : il désactive. Le libellé le dit.
  'sites:delete': 'Désactiver un site',

  // Conducteurs : lus et écrits avec les droits du patient. Reste pour les
  // écrans d'analyse et la page de renvoi /conducteurs/[id].
  'drivers:view': 'Voir les conducteurs',

  // Facturation
  'billing:view': 'Voir la facturation',

  // Admin
  // Miroir de la garde de rôle `access.supervision` : l'accueil lit la liste.
  'users:view': 'Voir la liste des comptes',
  'admin:users': 'Gérer les utilisateurs',
  'admin:agent-channels':
    "Gérer les canaux de l'assistant IA (WhatsApp, email)",
} as const;

export type Permission = keyof typeof PERMISSIONS;

// =============================================================================
// ROLE → PERMISSIONS MAPPING
// =============================================================================

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  // ADMIN : rôle technique (comptes, paramètres, sites, supervision) — sans accès dossiers patients ni facturation (P6)
  ADMIN: [
    'users:view',
    'admin:users',
    'admin:agent-channels',
    'appointments:view',
    'quality:view',
    'settings:view',
    'settings:manage',
    'sites:view',
    'sites:create',
    'sites:edit',
    'sites:delete',
  ],

  // SUPERUSER : toutes les permissions sans restriction (pour tests)
  SUPERUSER: [
    'patients:view',
    'patients:create',
    'patients:edit',
    'patients:delete',
    'patients:hard-delete',
    'patients:restore',
    'patients:view-deleted',
    'patients:bulk-import',
    'antecedents:view',
    'antecedents:edit',
    'exams:view',
    'exams:create',
    'exams:edit-site',
    'exams:delete',
    'exams:technical:view',
    'exams:technical:edit',
    'exams:clinical:view',
    'exams:clinical:edit',
    'exams:complete',
    'attachments:view',
    'attachments:upload',
    'attachments:delete',
    'consultations:view',
    'consultations:create',
    'consultations:edit',
    'consultations:cancel',
    'appointments:view',
    'appointments:create',
    'appointments:edit',
    'appointments:cancel',
    'events:view',
    'quality:view',
    'planning:view',
    'analytics:view',
    'reports:view',
    'reports:export',
    'patient-records:view',
    'records:share',
    'drivers:view',
    'billing:view',
    'sites:view',
    'settings:view',
    'settings:manage',
    'sites:create',
    'sites:edit',
    'sites:delete',
    'users:view',
    'admin:users',
    'admin:agent-channels',
    'ai-reports:view',
    'ai-reports:generate',
    'ai-reports:approve',
    'ai-reports:deliver',
  ],

  // STAFF : accueil (patients, RDV, facturation, événements) — ouvre un examen sans le remplir, lit la liste des comptes sans la gérer
  // (analytics volontairement exclu — réservé à DOCTEUR / SUPERUSER)
  STAFF: [
    'patients:view',
    'patients:create',
    'patients:edit',
    'patients:delete',
    'patients:restore',
    'patients:view-deleted',
    'patients:bulk-import',
    'antecedents:view',
    'antecedents:edit',
    'exams:view',
    'exams:create',
    'exams:edit-site',
    'exams:technical:view',
    'exams:clinical:view',
    'attachments:view',
    'consultations:view',
    'consultations:create',
    'consultations:edit',
    'consultations:cancel',
    'appointments:view',
    'appointments:create',
    'appointments:edit',
    'appointments:cancel',
    'events:view',
    'planning:view',
    'patient-records:view',
    'drivers:view',
    'billing:view',
    'sites:view',
    'settings:view',
    'users:view',
    // L'assistant seulement : les rapports sont au médecin (P16).
    'ai-reports:generate',
  ],

  // DOCTEUR : accès complet aux données médicales
  DOCTEUR: [
    'patients:view',
    'patients:create',
    'patients:edit',
    'patients:delete',
    'patients:restore',
    'patients:view-deleted',
    'patients:bulk-import',
    'antecedents:view',
    'antecedents:edit',
    'exams:view',
    'exams:create',
    'exams:edit-site',
    'exams:delete',
    'exams:technical:view',
    'exams:technical:edit',
    'exams:clinical:view',
    'exams:clinical:edit',
    'exams:complete',
    'attachments:view',
    'attachments:upload',
    'attachments:delete',
    'consultations:view',
    'consultations:create',
    'consultations:edit',
    'consultations:cancel',
    'appointments:view',
    'appointments:create',
    'appointments:edit',
    'appointments:cancel',
    'events:view',
    'quality:view',
    'planning:view',
    'analytics:view',
    'reports:view',
    'reports:export',
    'patient-records:view',
    'records:share',
    'drivers:view',
    'billing:view',
    'sites:view',
    'settings:view',
    'ai-reports:view',
    'ai-reports:generate',
    'ai-reports:approve',
    'ai-reports:deliver',
  ],

  // DATA_ENTRY : accès complet dépistage, pas d'analytics/billing/RDV/sites/admin
  // (analytics gaté — module non prêt pour ce rôle)
  DATA_ENTRY: [
    'patients:view',
    'patients:create',
    'patients:edit',
    'patients:delete',
    'patients:restore',
    'patients:view-deleted',
    'antecedents:view',
    'antecedents:edit',
    'exams:view',
    'exams:create',
    'exams:edit-site',
    'exams:delete',
    'exams:technical:view',
    'exams:technical:edit',
    'exams:clinical:view',
    'exams:clinical:edit',
    'exams:complete',
    'attachments:view',
    'attachments:upload',
    'attachments:delete',
    'patient-records:view',
    'quality:view',
    'drivers:view',
  ],

  // TECHNICIEN : patients et données techniques (P26 : il ouvre lui-même un examen)
  TECHNICIEN: [
    'patients:view',
    'patients:create',
    'patients:edit',
    'antecedents:view',
    'exams:view',
    'exams:create',
    'exams:technical:view',
    'exams:technical:edit',
    'exams:clinical:view',
    'consultations:view',
    // Lecture seule : `appointments.read` contient le technicien, pas `appointments.gestion`.
    'appointments:view',
    'patient-records:view',
    'drivers:view',
  ],
};

// =============================================================================
// HELPER FUNCTIONS - ROLES
// =============================================================================

export const hasRole = (
  user: AuthUser | null | undefined,
  role: Role,
): boolean => {
  return user?.role === role;
};

export const hasAnyRole = (
  user: AuthUser | null | undefined,
  roles: Role[],
): boolean => {
  return roles.some((role) => user?.role === role);
};

// =============================================================================
// HELPER FUNCTIONS - PERMISSIONS
// =============================================================================

export const getUserPermissions = (
  user: AuthUser | null | undefined,
): Permission[] => {
  if (!user?.role) return [];

  const rolePermissions = ROLE_PERMISSIONS[user.role as Role];
  return rolePermissions ?? [];
};

export const hasPermission = (
  user: AuthUser | null | undefined,
  permission: Permission,
): boolean => {
  return getUserPermissions(user).includes(permission);
};

export const hasAnyPermission = (
  user: AuthUser | null | undefined,
  permissions: Permission[],
): boolean => {
  const userPermissions = getUserPermissions(user);
  return permissions.some((p) => userPermissions.includes(p));
};

export const hasAllPermissions = (
  user: AuthUser | null | undefined,
  permissions: Permission[],
): boolean => {
  const userPermissions = getUserPermissions(user);
  return permissions.every((p) => userPermissions.includes(p));
};

// =============================================================================
// ACCESS CHECKS
// =============================================================================

export const canAccessInternalApp = (
  user: AuthUser | null | undefined,
): boolean => {
  return hasAnyRole(user, INTERNAL_APP_ROLES);
};

export const isAdmin = (user: AuthUser | null | undefined): boolean =>
  hasRole(user, ROLES.ADMIN);

export const isStaff = (user: AuthUser | null | undefined): boolean =>
  hasRole(user, ROLES.STAFF);

export const isDocteur = (user: AuthUser | null | undefined): boolean =>
  hasRole(user, ROLES.DOCTEUR);

export const isTechnicien = (user: AuthUser | null | undefined): boolean =>
  hasRole(user, ROLES.TECHNICIEN);

export const isSuperuser = (user: AuthUser | null | undefined): boolean =>
  hasRole(user, ROLES.SUPERUSER);

export const isDataEntry = (user: AuthUser | null | undefined): boolean =>
  hasRole(user, ROLES.DATA_ENTRY);

// =============================================================================
// LABELS
// =============================================================================

export const getRoleLabel = (role: Role): string => {
  const labels: Record<Role, string> = {
    ADMIN: 'Administrateur',
    STAFF: 'Accueil',
    DOCTEUR: 'Médecin',
    TECHNICIEN: 'Technicien',
    DATA_ENTRY: 'Agent de saisie',
    SUPERUSER: 'Super-utilisateur',
  };
  return labels[role] || role;
};

export const getPermissionLabel = (permission: Permission): string => {
  return PERMISSIONS[permission] || permission;
};

/** À qui s'adresser pour obtenir un droit de plus. */
export const phraseDemandeDeDroit = (role: string | undefined): string => {
  if (role === ROLES.SUPERUSER) {
    return 'Vos droits ne se changent que par un autre super-utilisateur.';
  }
  return role === ROLES.ADMIN
    ? 'Pour un droit de plus, adressez-vous au super-utilisateur.'
    : 'Pour un droit de plus, adressez-vous à votre administrateur.';
};
