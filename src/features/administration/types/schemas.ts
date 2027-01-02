import type { Role } from '@/lib/authorization';

// =============================================================================
// VUE D'ENSEMBLE — GET /analytics/admin-dashboard/?days=7
// =============================================================================

/** Ce que la vue d'ensemble lit ; la route en rend davantage. */
export type AdminDashboard = {
  users: { total: number; active: number; inactive: number };
  activity: {
    examens_window: number;
    examens_per_day: { date: string; adultes: number; enfants: number }[];
  };
  sites_activity: { key: string; label: string; count: number }[];
  ai_traffic: {
    runs_window: number;
    cost_usd_window: number;
    runs_per_day: { date: string; runs: number }[];
  };
  security: { login_failed_7d: number; access_denied_7d: number };
};

// =============================================================================
// REGISTRE DES CAPACITÉS — GET /users/capabilities/
// =============================================================================

export type CapabilityRegistryItem = {
  code: string;
  label: string;
  category: string;
  description: string;
};

// =============================================================================
// JOURNAL DE SÉCURITÉ — GET /users/security-audit/
// =============================================================================

export type SecurityAuditEvent = {
  id: number;
  event: string;
  event_display: string;
  user_id: number | null;
  user_email: string | null;
  ip_address: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

// =============================================================================
// JOURNAL DES MODIFICATIONS — /logs/audit/
// =============================================================================

/**
 * Auteur d'un changement.
 *
 * `id` est nul pour les écritures hors requête HTTP (commande de gestion,
 * tâche planifiée, migration) : le backend renvoie alors le libellé
 * « Système ». `email` survit à la suppression du compte — c'est ce qui rend
 * le journal opposable après le départ d'un utilisateur.
 */
export type AuditActor = {
  id: number | null;
  email: string | null;
  label: string;
};

/**
 * Une entrée du journal des modifications.
 *
 * `changes` associe à chaque champ modifié le couple [ancienne, nouvelle].
 * Quand `changes_redacted` vaut `true`, le backend a remplacé les VALEURS par
 * des points — l'appelant n'a pas la capacité `patients.read` — mais les NOMS
 * DE CHAMPS restent exacts. Ne jamais présenter ces points comme la valeur
 * réellement enregistrée : voir `audit-trail-viewer`.
 */
export type AuditTrailEntry = {
  id: number;
  timestamp: string;
  /** Libellé déjà résolu par le backend : « create », « update », … */
  action: string;
  actor: AuditActor;
  ip_address: string | null;
  app_label: string;
  model: string;
  model_label: string;
  object_id: string;
  object_repr: string;
  changes: Record<string, [string, string]>;
  changes_redacted: boolean;
};

/** Entrée du référentiel alimentant le filtre « type d'objet ». */
export type AuditedModel = {
  app_label: string;
  model: string;
  label: string;
};

// =============================================================================
// GROUPES DE PERMISSIONS — /users/permission-groups/
// =============================================================================

export type PermissionGroup = {
  id: number;
  name: string;
  description: string;
  is_system: boolean;
  capabilities: string[];
  user_ids: number[];
  created_at: string;
};

// =============================================================================
// COMPTES — GET /users/
// =============================================================================

/** Ce que les droits et les journaux lisent d'un compte. */
export type Compte = {
  id: number;
  email: string;
  role: Role;
  is_active: boolean;
  user_profile: { first_name: string; last_name: string } | null;
};
