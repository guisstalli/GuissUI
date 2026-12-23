'use client';

import { AppShell as Shell } from '@/app/_shell';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { EtatErreur } from '@/features/notifications/components/etat-erreur';
import { ReglagesNotifications } from '@/features/notifications/components/reglages/reglages-notifications';
import { CAPABILITY, useMyCapabilities } from '@/lib/capabilities';

export default function ReglagesNotificationsPage() {
  const { data, isError, isFetching, refetch } = useMyCapabilities();

  return (
    <Shell title="Paramètres">
      {/* Droits illisibles : le dire, plutôt qu'annoncer un accès refusé. */}
      {isError && !data ? (
        <EtatErreur
          message="Vos droits n’ont pas pu être lus."
          onReessayer={() => void refetch()}
          enCours={isFetching}
        />
      ) : (
        <CapabilityGate capability={CAPABILITY.NOTIFICATIONS_REGLAGES}>
          <ReglagesNotifications />
        </CapabilityGate>
      )}
    </Shell>
  );
}
