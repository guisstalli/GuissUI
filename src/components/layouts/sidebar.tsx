'use client';

import {
  BarChart3,
  Bell,
  Bot,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  ClipboardCheck,
  ChevronUp,
  ClipboardList,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Receipt,
  Scale,
  ScrollText,
  Settings,
  FileClock,
  Eye,
  Flag,
  ShieldAlert,
  Lightbulb,
  ShieldCheck,
  Sliders,
  Trash2,
  Truck,
  UserCircle,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';

import { Can } from '@/components/ui/can/can';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown/dropdown';
import { UniversiteLogo } from '@/components/ui/logo/universite-logo';
import { useNotifications } from '@/components/ui/notifications';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from '@/components/ui/sidebar';
import { paths } from '@/config/paths';
import { type AuthUser, deconnecter, useUser } from '@/lib/auth';
import {
  getRoleLabel,
  hasPermission,
  isAdminAreaPath,
  type Permission,
  ROLES,
} from '@/lib/authorization';
import { purgerBrouillons } from '@/lib/brouillons-examen';
import {
  CAPABILITY,
  type CapabilityCode,
  hasCapability,
  type MyCapabilities,
  useMyCapabilities,
} from '@/lib/capabilities';
import { cn } from '@/lib/utils';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';

type SubNavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: Permission;
};

type NavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: Permission | null;
  /** Capacité serveur requise en plus de la permission (gating optionnel). */
  capability?: CapabilityCode;
  children?: SubNavItem[];
};

type NavGroup = {
  label: string | null;
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    label: null,
    items: [
      {
        title: 'Tableau de bord',
        url: paths.dashboard.getHref(),
        icon: LayoutDashboard,
        permission: null,
      },
    ],
  },
  {
    label: 'Patients',
    items: [
      {
        title: 'Patients',
        url: paths.patients.list.getHref(),
        icon: Users,
        permission: 'patients:view',
        children: [
          {
            title: 'Liste des patients',
            url: paths.patients.list.getHref(),
            icon: Users,
            permission: 'patients:view',
          },
          {
            title: 'Examens',
            url: paths.exams.list.getHref(),
            icon: ClipboardList,
            permission: 'exams:view',
          },
          {
            title: 'Corbeille',
            url: paths.patients.trash.getHref(),
            icon: Trash2,
            permission: 'patients:view',
          },
        ],
      },
    ],
  },
  {
    label: 'Activité',
    items: [
      {
        title: 'Événements',
        url: paths.events.staff.list.getHref(),
        icon: CalendarRange,
        permission: 'appointments:view',
      },
      {
        title: 'Agenda',
        url: paths.rdv.staff.agenda.getHref(),
        icon: CalendarDays,
        permission: 'appointments:view',
        children: [
          {
            title: 'Rendez-vous',
            url: paths.rdv.staff.agenda.getHref(),
            icon: CalendarDays,
          },
          {
            title: 'Configuration',
            url: paths.rdv.staff.config.getHref(),
            icon: Settings,
          },
        ],
      },
    ],
  },
  {
    label: 'Analyse',
    items: [
      {
        title: 'Analytiques',
        url: paths.analytics.getHref(),
        icon: BarChart3,
        permission: 'analytics:view',
      },
      {
        title: 'Assistant IA',
        url: paths.aiReports.chat.getHref(),
        icon: Bot,
        permission: 'ai-reports:generate',
        capability: CAPABILITY.AI_CHAT_ACCESS,
      },
      {
        title: 'Rapports IA',
        url: paths.aiReports.list.getHref(),
        icon: FileText,
        permission: 'ai-reports:view',
      },
    ],
  },
  {
    label: 'Relecture',
    items: [
      {
        // Liste nominative : le serveur exige analytics.read ET patients.read.
        title: 'À relire',
        url: paths.aRelire.getHref(),
        icon: ClipboardCheck,
        permission: 'analytics:view',
        capability: CAPABILITY.PATIENTS_READ,
      },
      {
        // Ouvert à tous : chacun ne voit que ce qui lui est adressé ou qu'il
        // a émis. L'ADMIN y accède (chemin du portail d'administration).
        title: 'Signalements',
        url: paths.signalements.getHref(),
        icon: Flag,
        permission: null,
      },
    ],
  },
  {
    label: 'Conducteurs',
    items: [
      {
        title: 'Conducteurs',
        url: paths.drivers.list.getHref(),
        icon: Truck,
        permission: 'drivers:view',
        children: [
          {
            title: 'Liste des conducteurs',
            url: paths.drivers.list.getHref(),
            icon: Truck,
            permission: 'drivers:view',
          },
          {
            title: 'Corbeille',
            url: paths.drivers.trash.getHref(),
            icon: Trash2,
            permission: 'drivers:view',
          },
          {
            title: 'Examens',
            url: paths.drivers.exams.getHref(),
            icon: ClipboardList,
            permission: 'exams:view',
          },
          {
            title: 'Analytiques',
            url: paths.drivers.analytics.getHref(),
            icon: BarChart3,
            permission: 'analytics:view',
          },
        ],
      },
    ],
  },
  {
    label: 'Configuration',
    items: [
      {
        title: 'Sites',
        url: paths.sites.list.getHref(),
        icon: MapPin,
        permission: 'sites:view',
      },
      {
        title: 'Facturation',
        url: paths.billing.list.getHref(),
        icon: Receipt,
        permission: 'billing:view',
      },
      {
        title: 'Prestations',
        url: paths.configuration.prestations.getHref(),
        icon: Package,
        permission: 'sites:view',
      },
      {
        title: 'Canaux IA',
        url: paths.agentChannels.manage.getHref(),
        icon: MessageSquare,
        permission: 'admin:agent-channels',
      },
      {
        // Ouvert à tous : chacun y lit ses propres notifications. Les vues
        // réservées sont masquées dans la page, par permission.
        title: 'Notifications',
        url: paths.notifications.getHref(),
        icon: Bell,
        permission: null,
      },
      {
        title: 'Paramètres',
        url: paths.parametres.getHref(),
        icon: Sliders,
        // Gaté auparavant sur `sites:view` — « voir les sites » n'a aucun
        // rapport avec les rappels, la facturation ou la clinique.
        permission: 'settings:view',
      },
    ],
  },
];

/**
 * Section Administration : mélange gating par permission client (Utilisateurs)
 * et par capacité serveur (tableau de bord, sécurité, permissions).
 */
type AdminNavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: Permission;
  capability?: CapabilityCode;
};

const adminItems: AdminNavItem[] = [
  {
    // Intitulé distinct de celui de l'application (« Tableau de bord », vers
    // `/`) : un SUPERUSER voit légitimement les deux, et deux entrées de même
    // nom et même icône vers des destinations différentes sont indéchiffrables.
    // Reprend le titre de la page elle-même.
    title: "Vue d'ensemble",
    url: paths.administration.dashboard.getHref(),
    icon: LayoutDashboard,
    capability: CAPABILITY.ANALYTICS_ADMIN,
  },
  {
    title: 'Utilisateurs',
    url: paths.admin.users.getHref(),
    icon: ShieldCheck,
    permission: 'admin:users',
  },
  {
    title: 'Journal de sécurité',
    url: paths.administration.security.getHref(),
    icon: ShieldAlert,
    capability: CAPABILITY.SECURITY_AUDIT_VIEW,
  },
  {
    // Entrée distincte du « Journal de sécurité » ci-dessus : celui-ci porte
    // les MODIFICATIONS (quelles valeurs ont changé), l'autre les
    // CONSULTATIONS (qui a ouvert quel dossier). Même capacité d'accès, deux
    // sources et deux volumétries sans rapport.
    title: 'Journal des modifications',
    url: paths.administration.changeLog.getHref(),
    icon: FileClock,
    capability: CAPABILITY.SECURITY_AUDIT_VIEW,
  },
  {
    // Troisième journal : qui a OUVERT quel dossier, examen ou conducteur.
    title: 'Journal des lectures',
    url: paths.administration.readLog.getHref(),
    icon: Eye,
    capability: CAPABILITY.LOGS_READS_VIEW,
  },
  {
    // Détecte le jour même ce qui, en août 2026, n'a été vu qu'après trois
    // semaines — quand les données étaient déjà devenues inarbitrables.
    title: 'Qualité des données',
    url: paths.administration.dataQuality.getHref(),
    icon: ClipboardCheck,
    capability: CAPABILITY.ANALYTICS_ADMIN,
  },
  {
    // Les 24 valeurs concurrentes du 23 août dormaient dans un fichier que
    // personne n'ouvrait : ici, elles ont un destinataire.
    title: 'Valeurs à arbitrer',
    url: paths.administration.arbitrations.getHref(),
    icon: Scale,
    capability: CAPABILITY.QUALITY_ARBITRATE,
  },
  {
    // Le 17/09/2026, personne ne savait d'où venait la règle qui refusait 102
    // enregistrements. Elle est désormais lisible sans ouvrir le code.
    title: 'Règles de saisie',
    url: paths.administration.inputRules.getHref(),
    icon: ScrollText,
    capability: CAPABILITY.ANALYTICS_ADMIN,
  },
  {
    title: 'Permissions',
    url: paths.administration.permissions.getHref(),
    icon: KeyRound,
    capability: CAPABILITY.PERMISSIONS_MANAGE,
  },
  {
    title: 'Insights IA',
    url: paths.administration.aiInsights.getHref(),
    icon: Lightbulb,
    capability: CAPABILITY.ANALYTICS_ADMIN,
  },
];

/** Toutes les URL navigables, racine exclue. */
export function allNavUrls(): string[] {
  return [
    ...navGroups.flatMap((g) =>
      g.items.flatMap((i) => [i.url, ...(i.children?.map((c) => c.url) ?? [])]),
    ),
    ...adminItems.map((i) => i.url),
  ].filter((url) => url && url !== '/');
}

/**
 * L'URL la plus PRÉCISE qui corresponde au chemin courant.
 *
 * La règle précédente marquait actif tout lien dont l'URL préfixait le chemin.
 * Sur `/administration/securite`, « Tableau de bord » (`/administration`) ET
 * « Journal de sécurité » s'allumaient donc ensemble : l'utilisateur ne savait
 * plus où il se trouvait.
 *
 * On retient la plus longue correspondance, et elle seule. Une entrée parente
 * reste signalée par `isParentActive`, qui teste ses enfants — jamais par sa
 * propre URL.
 */
export function resolveActiveUrl(
  pathname: string,
  candidats: string[],
): string | undefined {
  return candidats
    .filter((url) => pathname === url || pathname.startsWith(url + '/'))
    .sort((a, b) => b.length - a.length)[0];
}

// `isAdminItemVisible` a ete retiree : les entrees d'administration passent
// desormais par `isNavItemVisible`, qui applique exactement les memes regles
// (permission cliente puis capacite serveur) apres normalisation de
// `permission` a `null`. Une seule fonction, donc une seule regle a maintenir.

const roleColors: Record<string, string> = {
  ADMIN: 'bg-red-500',
  STAFF: 'bg-blue-500',
  DOCTEUR: 'bg-green-500',
  TECHNICIEN: 'bg-amber-500',
};

function getInitials(name: string, email: string): string {
  if (name && name.trim()) {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }
  return email.slice(0, 2).toUpperCase();
}

function CollapsibleNavItem({
  item,
  isActive,
}: {
  item: NavItem;
  isActive: (url: string) => boolean;
}) {
  const isParentActive = item.children?.some((c) => isActive(c.url)) ?? false;
  const [open, setOpen] = React.useState(isParentActive);

  React.useEffect(() => {
    if (isParentActive) setOpen(true);
  }, [isParentActive]);

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="group/collapsible"
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            tooltip={item.title}
            isActive={isParentActive}
            className="w-full"
          >
            <item.icon className="size-4" />
            <span>{item.title}</span>
            <ChevronRight className="ml-auto size-4 transition-transform group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {item.children?.map((child) => {
              const subItem = (
                <SidebarMenuSubItem key={child.title}>
                  <SidebarMenuSubButton asChild isActive={isActive(child.url)}>
                    <Link href={child.url}>
                      <child.icon className="size-3.5" />
                      <span>{child.title}</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              );

              if (child.permission) {
                return (
                  <Can key={child.title} permission={child.permission}>
                    {subItem}
                  </Can>
                );
              }
              return subItem;
            })}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

/**
 * Détermine si un item de navigation est visible pour l'utilisateur courant.
 * Pour un item avec ``children``, on considère qu'il est visible dès que :
 *   - sa propre permission est satisfaite (ou absente), ET
 *   - au moins un de ses enfants l'est aussi (si la liste n'est pas vide).
 * Cela évite d'afficher un parent collapsible vide.
 */
function isNavItemVisible(
  item: NavItem,
  user: AuthUser | null | undefined,
  caps: MyCapabilities | undefined,
): boolean {
  // ADMIN ne peut atteindre que l'espace d'administration : lui proposer un
  // lien hors de cet espace est un piège, il en serait renvoyé aussitôt.
  // « Tableau de bord » (permission: null, donc visible de tous) apparaissait
  // ainsi DEUX fois — vers `/`, injoignable, et vers `/administration`. La
  // règle est dérivée de celle des gardes plutôt que traitée au cas par cas.
  if (user?.role === ROLES.ADMIN && !isAdminAreaPath(item.url)) return false;

  const selfVisible =
    item.permission === null || hasPermission(user, item.permission);
  if (!selfVisible) return false;
  // Gating par capacité serveur en surcouche (ex. Assistant IA / ai.chat.access).
  if (item.capability && !hasCapability(caps, item.capability)) return false;
  if (!item.children || item.children.length === 0) return true;
  return item.children.some(
    (child) => !child.permission || hasPermission(user, child.permission),
  );
}

const DECONNEXION_SANS_ENREGISTRER = {
  titre: 'Se déconnecter sans enregistrer ?',
  description:
    'Des modifications ne sont pas enregistrées. À la déconnexion, elles seront effacées de ce poste.',
  libelleConfirmer: 'Se déconnecter sans enregistrer',
  efface: true,
};

/** Sans réseau, on reste connecté : la page reprend sa protection. */
const seDeconnecter = () =>
  deconnecter().catch(() => {
    useGardeNavigationStore.setState({ sortieConfirmee: false });
    useNotifications.getState().addNotification({
      type: 'error',
      title: 'Déconnexion impossible',
      message: 'Vérifiez la connexion internet, puis réessayez.',
    });
  });

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const demanderAvant = useGardeNavigationStore((etat) => etat.demanderAvant);
  const userId = user?.id;
  // Poste partagé : le brouillon d'un autre compte ne reste pas dans l'onglet.
  React.useEffect(() => {
    if (userId) purgerBrouillons(userId);
  }, [userId]);
  const { data: myCapabilities } = useMyCapabilities();

  /**
   * Seul le chemin le PLUS PRÉCIS s'allume.
   *
   * L'ancienne règle marquait actif tout lien dont l'URL préfixait le chemin
   * courant. Sur `/administration/securite`, « Tableau de bord »
   * (`/administration`) ET « Journal de sécurité » s'allumaient donc
   * ensemble : l'utilisateur ne savait plus où il se trouvait.
   *
   * On retient la plus longue URL connue qui préfixe le chemin, et elle seule
   * est active. Une entrée parente reste signalée par `isParentActive`, qui
   * teste ses enfants — pas par sa propre URL.
   */
  const meilleureCorrespondance = React.useMemo(
    () => resolveActiveUrl(pathname, allNavUrls()),
    [pathname],
  );

  const isActive = (url: string) => {
    if (url === '/') return pathname === '/';
    return url === meilleureCorrespondance;
  };

  // Filtre les groupes : on ne rend ni le label ni le bloc si AUCUN item du
  // groupe n'est visible pour le rôle courant. Évite les labels orphelins
  // (ex. « Analyse » seul quand l'utilisateur n'a pas 'analytics:view').
  const visibleGroups = React.useMemo(() => {
    // « Administration » etait rendu dans un bloc separe, donc TOUJOURS en
    // dernier — un administrateur voyait « Configuration » avant son propre
    // espace. Les deux groupes n'ont que des liens simples : on les rend par le
    // meme chemin, en inserant Administration JUSTE AVANT Configuration.
    // `navGroups` n'est pas modifie, donc `allNavUrls()` reste exact.
    const groupeAdministration: NavGroup = {
      label: 'Administration',
      items: adminItems.map((item) => ({
        ...item,
        permission: item.permission ?? null,
      })),
    };

    const ordonnes: NavGroup[] = [];
    for (const group of navGroups) {
      if (group.label === 'Configuration') ordonnes.push(groupeAdministration);
      ordonnes.push(group);
    }

    return ordonnes
      .map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          isNavItemVisible(item, user, myCapabilities),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [user, myCapabilities]);

  const initials = user ? getInitials(user.name ?? '', user.email ?? '') : 'U';
  const avatarBg = roleColors[user?.role ?? ''] ?? 'bg-muted';
  const roleLabel = user?.role
    ? getRoleLabel(user.role as Parameters<typeof getRoleLabel>[0])
    : '';

  return (
    <Sidebar collapsible="icon">
      {/* Header — Logo */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href={paths.dashboard.getHref()}>
                <UniversiteLogo className="size-8 shrink-0" size={32} />
                <div className="flex flex-col gap-0 leading-none">
                  <span className="text-sm font-bold tracking-wider">
                    GUISS
                  </span>
                  <span className="text-[10px] font-medium tracking-widest text-cyan-500">
                    TALLI
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* Main navigation */}
      <SidebarContent>
        {/* Clé sur une identité STABLE, pas sur l'index : `visibleGroups` est
            filtré par les capacités, qui arrivent après le premier rendu. La
            liste change alors de longueur et un index ferait réutiliser le
            mauvais nœud. Repli sur le premier lien du groupe quand il n'a pas
            d'intitulé (le groupe principal). */}
        {visibleGroups.map((group) => (
          <SidebarGroup key={group.label ?? group.items[0]?.url ?? 'principal'}>
            {group.label && (
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  if (item.children && item.children.length > 0) {
                    const node = (
                      <CollapsibleNavItem
                        key={item.title}
                        item={item}
                        isActive={isActive}
                      />
                    );
                    if (item.permission) {
                      return (
                        <Can key={item.title} permission={item.permission}>
                          {node}
                        </Can>
                      );
                    }
                    return node;
                  }

                  const menuItem = (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive(item.url)}
                        tooltip={item.title}
                      >
                        <Link href={item.url}>
                          <item.icon className="size-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );

                  if (item.permission) {
                    return (
                      <Can key={item.title} permission={item.permission}>
                        {menuItem}
                      </Can>
                    );
                  }
                  return menuItem;
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}

        {/* La section Administration n'a plus de bloc dedie : elle est fusionnee
            dans `visibleGroups` ci-dessus pour passer AVANT Configuration. */}
      </SidebarContent>

      {/* Footer — User menu */}
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <div
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white',
                      avatarBg,
                    )}
                    aria-hidden="true"
                  >
                    {initials}
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">
                      {user?.name || user?.email || 'Utilisateur'}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {roleLabel}
                    </span>
                  </div>
                  <ChevronUp className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="end"
                className="w-56 rounded-lg"
                sideOffset={4}
              >
                <DropdownMenuItem
                  onClick={() => demanderAvant(() => router.push('/profil'))}
                >
                  <UserCircle className="mr-2 size-4" aria-hidden="true" />
                  Mon profil
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    demanderAvant(() => router.push(paths.parametres.getHref()))
                  }
                >
                  <Settings className="mr-2 size-4" aria-hidden="true" />
                  Paramètres
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() =>
                    demanderAvant(
                      () => void seDeconnecter(),
                      DECONNEXION_SANS_ENREGISTRER,
                    )
                  }
                  className="focus:bg-destructive/10 text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 size-4" aria-hidden="true" />
                  Se déconnecter
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
