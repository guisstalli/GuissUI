import {
  BarChart3,
  Bell,
  Bot,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  Eye,
  FileClock,
  FileText,
  Flag,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  type LucideIcon,
  MapPin,
  MessageSquare,
  Package,
  Receipt,
  Scale,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';

import { paths } from '@/config/paths';
import type { AuthUser } from '@/lib/auth';
import {
  hasPermission,
  isAdminAreaPath,
  isPathBlockedForRole,
  type Permission,
  type Role,
  ROLES,
} from '@/lib/authorization';
import {
  CAPABILITY,
  type CapabilityCode,
  hasCapability,
  type MyCapabilities,
} from '@/lib/capabilities';

/** Groupe où se range une entrée accordée en plus du menu du rôle. */
type NomDeGroupe =
  | 'Activité'
  | 'Analyse'
  | 'Comptes et droits'
  | 'Réglages'
  | 'Patients';

export type EntreeMenu = {
  titre: string;
  url: string;
  icone: LucideIcon;
  /** Capacité du serveur : c'est elle qui montre ou cache l'entrée. */
  capacite?: CapabilityCode;
  /** Garde de rôle du serveur, quand il n'a pas de capacité pour cet écran. */
  permission?: Permission;
  groupe?: NomDeGroupe;
};

export type GroupeMenu = { nom: string | null; entrees: EntreeMenu[] };

/**
 * Toutes les entrées, une seule fois. Une entrée n'existe ici que si sa page
 * existe : « Revue des droits » s'ajoutera avec la sienne.
 */
const ENTREES = {
  vueDEnsemble: {
    titre: "Vue d'ensemble",
    url: paths.administration.dashboard.getHref(),
    icone: LayoutDashboard,
    capacite: CAPABILITY.ANALYTICS_ADMIN,
    groupe: 'Comptes et droits',
  },
  tableauDeBord: {
    titre: 'Tableau de bord',
    url: paths.dashboard.getHref(),
    icone: LayoutDashboard,
  },
  maJournee: {
    titre: 'Ma journée',
    url: paths.maJournee.getHref(),
    icone: CalendarCheck,
    capacite: CAPABILITY.EXAMS_READ,
  },
  aRelire: {
    // Liste nominative : le serveur exige analytics.read ET patients.read.
    // Le médecin l'ouvre depuis son tableau de bord.
    titre: 'À relire',
    url: paths.aRelire.getHref(),
    icone: ClipboardCheck,
    capacite: CAPABILITY.PATIENTS_READ,
    permission: 'analytics:view',
  },
  patients: {
    titre: 'Patients',
    url: paths.patients.list.getHref(),
    icone: Users,
    capacite: CAPABILITY.PATIENTS_READ,
    groupe: 'Patients',
  },
  examens: {
    titre: 'Examens',
    url: paths.exams.list.getHref(),
    icone: ClipboardList,
    capacite: CAPABILITY.EXAMS_READ,
    groupe: 'Patients',
  },
  evenements: {
    titre: 'Événements',
    url: paths.events.staff.list.getHref(),
    icone: CalendarRange,
    permission: 'events:view',
  },
  rendezVous: {
    titre: 'Rendez-vous',
    url: paths.rdv.staff.agenda.getHref(),
    icone: CalendarDays,
    permission: 'appointments:view',
  },
  facturation: {
    titre: 'Facturation',
    url: paths.billing.list.getHref(),
    icone: Receipt,
    capacite: CAPABILITY.BILLING_VIEW,
    groupe: 'Activité',
  },
  notifications: {
    titre: 'Notifications',
    url: paths.notifications.getHref(),
    icone: Bell,
  },
  analytiques: {
    titre: 'Analytiques',
    url: paths.analytics.getHref(),
    icone: BarChart3,
    permission: 'analytics:view',
  },
  qualite: {
    titre: 'Qualité des données',
    url: paths.administration.dataQuality.getHref(),
    icone: ShieldCheck,
    permission: 'quality:view',
  },
  assistant: {
    titre: 'Assistant IA',
    url: paths.aiReports.chat.getHref(),
    icone: Bot,
    capacite: CAPABILITY.AI_CHAT_ACCESS,
    groupe: 'Analyse',
  },
  rapports: {
    titre: 'Rapports IA',
    url: paths.aiReports.list.getHref(),
    icone: FileText,
    capacite: CAPABILITY.AI_REPORTS_VIEW,
    groupe: 'Analyse',
  },
  canaux: {
    titre: 'Canaux IA',
    url: paths.agentChannels.manage.getHref(),
    icone: MessageSquare,
    permission: 'admin:agent-channels',
  },
  propositions: {
    titre: "Propositions de l'assistant",
    url: paths.administration.aiInsights.getHref(),
    icone: Lightbulb,
    capacite: CAPABILITY.ANALYTICS_ADMIN,
    groupe: 'Analyse',
  },
  utilisateurs: {
    titre: 'Utilisateurs',
    url: paths.admin.users.getHref(),
    icone: ShieldCheck,
    capacite: CAPABILITY.USERS_MANAGE,
    groupe: 'Comptes et droits',
  },
  droits: {
    titre: 'Droits',
    url: paths.administration.permissions.getHref(),
    icone: KeyRound,
    capacite: CAPABILITY.PERMISSIONS_MANAGE,
    groupe: 'Comptes et droits',
  },
  journalSecurite: {
    titre: 'Journal de sécurité',
    url: paths.administration.security.getHref(),
    icone: ShieldAlert,
    capacite: CAPABILITY.SECURITY_AUDIT_VIEW,
    groupe: 'Comptes et droits',
  },
  journalLectures: {
    titre: 'Journal des lectures',
    url: paths.administration.readLog.getHref(),
    icone: Eye,
    capacite: CAPABILITY.LOGS_READS_VIEW,
    groupe: 'Comptes et droits',
  },
  journalModifications: {
    titre: 'Journal des modifications',
    url: paths.administration.changeLog.getHref(),
    icone: FileClock,
    capacite: CAPABILITY.SECURITY_AUDIT_VIEW,
    groupe: 'Comptes et droits',
  },
  sites: {
    titre: 'Sites',
    url: paths.sites.list.getHref(),
    icone: MapPin,
    capacite: CAPABILITY.CONFIG_VIEW,
    groupe: 'Réglages',
  },
  prestations: {
    titre: 'Prestations',
    url: paths.configuration.prestations.getHref(),
    icone: Package,
    capacite: CAPABILITY.BILLING_VIEW,
    groupe: 'Réglages',
  },
  reglesSaisie: {
    titre: 'Règles de saisie',
    url: paths.administration.inputRules.getHref(),
    icone: ScrollText,
  },
  parametres: {
    titre: 'Paramètres',
    url: paths.parametres.getHref(),
    icone: Sliders,
    capacite: CAPABILITY.CONFIG_VIEW,
    groupe: 'Réglages',
  },

  // --- Provisoires : pages que la maquette range ailleurs. Chaque entrée part
  // quand cet « ailleurs » est livré, sinon la page n'aurait plus de chemin. ---
  // Vers les onglets Conducteurs et Corbeille de Patients et d'Examens.
  conducteurs: {
    titre: 'Conducteurs',
    url: paths.drivers.list.getHref(),
    icone: Truck,
    permission: 'drivers:view',
  },
  examensConducteurs: {
    titre: 'Examens des conducteurs',
    url: paths.drivers.exams.getHref(),
    icone: ClipboardList,
    permission: 'drivers:view',
  },
  corbeillePatients: {
    titre: 'Corbeille des patients',
    url: paths.patients.trash.getHref(),
    icone: Trash2,
    capacite: CAPABILITY.PATIENTS_DELETE,
    groupe: 'Patients',
  },
  corbeilleConducteurs: {
    titre: 'Corbeille des conducteurs',
    url: paths.drivers.trash.getHref(),
    icone: Trash2,
    capacite: CAPABILITY.PATIENTS_DELETE,
    groupe: 'Patients',
  },
  // Vers un bouton de l'écran Rendez-vous.
  reglagesAgenda: {
    titre: "Réglages de l'agenda",
    url: paths.rdv.staff.config.getHref(),
    icone: Settings,
    permission: 'appointments:view',
  },
  // Vers l'onglet Conducteurs d'Analytiques.
  analytiquesConducteurs: {
    titre: 'Analytiques conducteurs',
    url: paths.drivers.analytics.getHref(),
    icone: BarChart3,
    permission: 'analytics:view',
  },
  // Tuile du tableau de bord pour le médecin et le super-utilisateur ; l'entrée
  // reste pour un autre rôle à qui un groupe accorde ce droit.
  arbitrages: {
    titre: 'Valeurs à arbitrer',
    url: paths.administration.arbitrations.getHref(),
    icone: Scale,
    capacite: CAPABILITY.QUALITY_ARBITRATE,
    groupe: 'Analyse',
  },
  // Vers les notifications de la personne.
  signalements: {
    titre: 'Signalements',
    url: paths.signalements.getHref(),
    icone: Flag,
  },
} satisfies Record<string, EntreeMenu>;

type Cle = keyof typeof ENTREES;
type MenuDuRole = {
  groupes: [nom: string | null, cles: Cle[]][];
  /** Ouvertes par une capacité du rôle, mais que son menu ne montre pas. */
  horsMenu?: Cle[];
};

/** Ordre et groupes seulement. Ce qui s'affiche dépend des droits. */
const MENUS: Record<Role, MenuDuRole> = {
  DOCTEUR: {
    groupes: [
      [
        null,
        [
          'tableauDeBord',
          'patients',
          'examens',
          'conducteurs',
          'examensConducteurs',
          'corbeillePatients',
          'corbeilleConducteurs',
        ],
      ],
      [
        'Activité',
        [
          'evenements',
          'rendezVous',
          'reglagesAgenda',
          'facturation',
          'notifications',
        ],
      ],
      [
        'Analyse',
        [
          'analytiques',
          'analytiquesConducteurs',
          'qualite',
          'signalements',
          'assistant',
          'rapports',
        ],
      ],
      ['Réglages', ['sites', 'prestations', 'reglesSaisie', 'parametres']],
    ],
    horsMenu: ['arbitrages'],
  },
  DATA_ENTRY: {
    groupes: [
      [
        null,
        [
          'maJournee',
          'patients',
          'examens',
          'conducteurs',
          'examensConducteurs',
          'corbeillePatients',
          'corbeilleConducteurs',
          'qualite',
          'signalements',
          'notifications',
        ],
      ],
    ],
    horsMenu: ['sites', 'parametres'],
  },
  TECHNICIEN: {
    groupes: [
      [
        null,
        [
          'maJournee',
          'patients',
          'examens',
          'conducteurs',
          'examensConducteurs',
          'rendezVous',
          'signalements',
          'notifications',
        ],
      ],
    ],
  },
  STAFF: {
    groupes: [
      [
        null,
        [
          'tableauDeBord',
          'patients',
          'examens',
          'conducteurs',
          'examensConducteurs',
          'corbeillePatients',
          'corbeilleConducteurs',
        ],
      ],
      [
        'Activité',
        [
          'evenements',
          'rendezVous',
          'reglagesAgenda',
          'facturation',
          'notifications',
        ],
      ],
      ['Analyse', ['signalements', 'assistant']],
      ['Réglages', ['sites', 'prestations', 'parametres', 'utilisateurs']],
    ],
    // P16 : rapports réservés au médecin et au super-utilisateur.
    horsMenu: ['rapports'],
  },
  ADMIN: {
    groupes: [
      [null, ['vueDEnsemble']],
      ['Comptes et droits', ['utilisateurs', 'droits']],
      [
        'Suivi',
        [
          'journalSecurite',
          'journalLectures',
          'journalModifications',
          'qualite',
          'signalements',
        ],
      ],
      ['Activité', ['rendezVous', 'reglagesAgenda', 'notifications']],
      ['Assistant IA', ['canaux', 'propositions']],
      // Sites et Règles de saisie : provisoires ici, Paramètres ne les a pas.
      ['Réglages', ['sites', 'reglesSaisie', 'parametres']],
    ],
  },
  SUPERUSER: {
    groupes: [
      [
        null,
        [
          'vueDEnsemble',
          'tableauDeBord',
          'aRelire',
          'patients',
          'examens',
          'conducteurs',
          'examensConducteurs',
          'corbeillePatients',
          'corbeilleConducteurs',
        ],
      ],
      [
        'Activité',
        [
          'evenements',
          'rendezVous',
          'reglagesAgenda',
          'facturation',
          'notifications',
        ],
      ],
      [
        'Analyse',
        [
          'analytiques',
          'analytiquesConducteurs',
          'qualite',
          'signalements',
          'assistant',
          'rapports',
          'canaux',
          'propositions',
        ],
      ],
      [
        'Comptes, droits et journaux',
        [
          'utilisateurs',
          'droits',
          'journalSecurite',
          'journalLectures',
          'journalModifications',
        ],
      ],
      // Règles de saisie : provisoire ici, Paramètres ne l'a pas encore.
      ['Réglages', ['sites', 'prestations', 'reglesSaisie', 'parametres']],
    ],
    horsMenu: ['arbitrages'],
  },
};

/** Toutes les URL navigables. */
export const allNavUrls = (): string[] =>
  Object.values(ENTREES).map(({ url }) => url);

/** La personne peut-elle ouvrir cette page ? */
function estOuverte(
  entree: EntreeMenu,
  user: AuthUser,
  capacites: MyCapabilities | undefined,
): boolean {
  if (user.role === ROLES.ADMIN && !isAdminAreaPath(entree.url)) return false;
  if (isPathBlockedForRole(user.role, entree.url)) return false;
  if (entree.permission && !hasPermission(user, entree.permission)) {
    return false;
  }
  // Droits illisibles (panne) : on garde le menu du rôle. La page dit qu'elle
  // n'a pas pu vérifier, et l'API décide.
  return !entree.capacite || !capacites
    ? true
    : hasCapability(capacites, entree.capacite);
}

/**
 * Le menu de la personne : l'ordre vient du rôle, la visibilité des droits.
 * Une capacité accordée par un groupe, au-delà du rôle, ajoute son entrée.
 */
export function menuDe(
  user: AuthUser | null | undefined,
  capacites: MyCapabilities | undefined,
): GroupeMenu[] {
  const menu = user && MENUS[user.role as Role];
  if (!menu) return [];

  const groupes: GroupeMenu[] = menu.groupes.map(([nom, cles]) => ({
    nom,
    entrees: cles
      .map((cle): EntreeMenu => ENTREES[cle])
      .filter((entree) => estOuverte(entree, user, capacites)),
  }));

  if (capacites) {
    const connues = new Set<Cle>([
      ...menu.groupes.flatMap(([, cles]) => cles),
      ...(menu.horsMenu ?? []),
    ]);
    for (const [cle, entree] of Object.entries(ENTREES) as [
      Cle,
      EntreeMenu,
    ][]) {
      if (connues.has(cle) || !entree.capacite || !entree.groupe) continue;
      if (!estOuverte(entree, user, capacites)) continue;
      const groupe = groupes.find(({ nom }) => nom === entree.groupe);
      if (groupe) groupe.entrees.push(entree);
      else groupes.push({ nom: entree.groupe, entrees: [entree] });
    }
  }

  return groupes.filter(({ entrees }) => entrees.length > 0);
}

/**
 * L'URL la plus PRÉCISE qui corresponde au chemin courant.
 *
 * Sur `/administration/securite`, « Vue d'ensemble » (`/administration`) et
 * « Journal de sécurité » s'allumeraient sinon ensemble : on ne saurait plus
 * où l'on se trouve.
 */
export function resolveActiveUrl(
  pathname: string,
  candidats: string[],
): string | undefined {
  return candidats
    .filter((url) => pathname === url || pathname.startsWith(url + '/'))
    .sort((a, b) => b.length - a.length)[0];
}
