'use client';

import { Sliders } from 'lucide-react';
import { useSearchParams } from 'next/navigation';

import { AppShell as Shell } from '@/app/_shell';
import { buttonVariants } from '@/components/ui/button/button';
import { Link } from '@/components/ui/link';
import { paths } from '@/config/paths';
import { CentreNotifications } from '@/features/notifications/components/centre/centre-notifications';
import { EtatChargement } from '@/features/notifications/components/etat-chargement';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';
import { cn } from '@/utils/cn';

/** Garde la vue dans l'adresse, sans recharger la page. */
function noterVue(vue: string) {
  const url = new URL(window.location.href);
  url.searchParams.set('vue', vue);
  window.history.replaceState(null, '', url);
}

export default function NotificationsPage() {
  const vueInitiale = useSearchParams()?.get('vue');
  const { data: droits, isPending, refetch } = useMyCapabilities();

  if (isPending) {
    return (
      <Shell title="Notifications">
        <EtatChargement libelle="Chargement des notifications" />
      </Shell>
    );
  }

  return (
    <Shell title="Notifications">
      {!droits && (
        <p
          role="alert"
          className="mb-4 rounded-lg border bg-warning-subtle px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
        >
          Vos droits n’ont pas pu être lus. Seules vos notifications sont
          affichées.{' '}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => void refetch()}
          >
            Réessayer
          </button>
        </p>
      )}
      <CentreNotifications
        peutAppeler={hasCapability(droits, CAPABILITY.NOTIFICATIONS_APPELS)}
        vueInitiale={vueInitiale}
        onVue={noterVue}
        actions={
          hasCapability(droits, CAPABILITY.NOTIFICATIONS_REGLAGES) && (
            <Link
              href={paths.notifications.reglages.getHref()}
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-10 text-foreground',
              )}
            >
              <Sliders className="size-4" aria-hidden="true" />
              Réglages
            </Link>
          )
        }
      />
    </Shell>
  );
}
