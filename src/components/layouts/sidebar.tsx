'use client';

import { ChevronRight, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';

import { UniversiteLogo } from '@/components/ui/logo/universite-logo';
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
  SidebarMenuSkeleton,
} from '@/components/ui/sidebar';
import { paths } from '@/config/paths';
import { initiales, pastilleDuRole } from '@/lib/apparence-role';
import { type AuthUser, useUser } from '@/lib/auth';
import {
  accueilDuRole,
  getRoleLabel,
  isSuperuser,
  type Role,
} from '@/lib/authorization';
import { purgerBrouillons } from '@/lib/brouillons-examen';
import { useMyCapabilities } from '@/lib/capabilities';
import { usePropositionsOuvertes } from '@/lib/ecrans-de-chantier';
import { cn } from '@/lib/utils';

import { allNavUrls, menuDe, resolveActiveUrl } from './menu';

/** Place gardée le temps de la première réponse : rien n'apparaît puis disparaît. */
function MenuEnAttente() {
  return (
    <SidebarGroup role="status" aria-busy="true">
      <span className="sr-only">Vérification de vos droits…</span>
      <SidebarMenu aria-hidden="true">
        {Array.from({ length: 6 }, (_, rang) => (
          <SidebarMenuItem key={rang}>
            <SidebarMenuSkeleton showIcon />
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

function MonProfil({ user, actif }: { user: AuthUser; actif: boolean }) {
  const nom = user.name || user.email || 'Utilisateur';
  const role = getRoleLabel(user.role as Role);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          size="lg"
          isActive={actif}
          tooltip="Mon profil"
        >
          <Link
            href={paths.profil.getHref()}
            aria-current={actif ? 'page' : undefined}
            aria-label={`Mon profil : ${nom}, ${role}`}
          >
            <span
              aria-hidden="true"
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                pastilleDuRole(user.role),
              )}
            >
              {initiales(user.name, user.email)}
            </span>
            <span className="grid min-w-0 flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold">{nom}</span>
              <span className="truncate text-xs text-muted-foreground">
                {role}
              </span>
            </span>
            <ChevronRight className="ml-auto" aria-hidden="true" />
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useUser();
  const userId = user?.id;
  // Poste partagé : le brouillon d'un autre compte ne reste pas dans l'onglet.
  React.useEffect(() => {
    if (userId) purgerBrouillons(userId);
  }, [userId]);

  const {
    data: capacites,
    isLoading,
    isError,
    refetch,
  } = useMyCapabilities({ enabled: !!userId });

  // L'URL la plus longue qui préfixe le chemin, et elle seule, est active.
  const urlActive = React.useMemo(
    () => resolveActiveUrl(pathname, allNavUrls()),
    [pathname],
  );
  const menu = menuDe(user, capacites);
  const propositions = paths.administration.aiInsights.getHref();
  const propositionsOuvertes = usePropositionsOuvertes({
    enabled: menu.some(({ entrees }) =>
      entrees.some(({ url }) => url === propositions),
    ),
  });
  // Le super-utilisateur a toutes les entrées : lignes serrées, sur ordinateur.
  const serre = isSuperuser(user);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href={accueilDuRole(user?.role).href}>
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

      <SidebarContent>
        <nav aria-label="Menu principal">
          {isLoading ? (
            <MenuEnAttente />
          ) : (
            menu.map(({ nom, entrees }) => (
              <SidebarGroup
                key={nom ?? 'principal'}
                className={cn(serre && 'md:py-0.5')}
              >
                {nom && (
                  <SidebarGroupLabel className={cn(serre && 'md:h-6')}>
                    {nom}
                  </SidebarGroupLabel>
                )}
                <SidebarGroupContent>
                  <SidebarMenu className={cn(serre && 'md:gap-px')}>
                    {entrees.map(({ titre, url, icone: Icone }) => {
                      if (url === propositions && !propositionsOuvertes) {
                        return null;
                      }
                      const actif = url === urlActive;
                      return (
                        <SidebarMenuItem key={url}>
                          <SidebarMenuButton
                            asChild
                            isActive={actif}
                            tooltip={titre}
                            className={cn(
                              'h-11 md:h-8',
                              serre && 'md:h-[26px] md:text-[13px]',
                            )}
                          >
                            <Link
                              href={url}
                              aria-current={actif ? 'page' : undefined}
                            >
                              <Icone aria-hidden="true" />
                              <span>{titre}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))
          )}
          {isError && !capacites && (
            <div
              role="alert"
              className="mx-2 rounded-md border p-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden"
            >
              <p>Vos droits n&apos;ont pas pu être lus.</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="mt-1 inline-flex min-h-6 items-center gap-1 font-medium text-foreground underline"
              >
                <RefreshCw className="size-3" aria-hidden="true" />
                Réessayer
              </button>
            </div>
          )}
        </nav>
      </SidebarContent>

      <SidebarFooter>
        {user && (
          <MonProfil user={user} actif={pathname === paths.profil.getHref()} />
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
