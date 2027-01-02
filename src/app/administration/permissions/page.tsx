'use client';

import { Suspense } from 'react';

import { AppShell as Shell } from '@/app/_shell';
import { ChangerRole } from '@/features/admin/components/compte/changer-role';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { Droits } from '@/features/administration/components/droits/droits';
import { CAPABILITY } from '@/lib/capabilities';

export default function AdministrationPermissionsPage() {
  return (
    <Shell title="Droits">
      <CapabilityGate capability={CAPABILITY.PERMISSIONS_MANAGE}>
        <Suspense>
          <Droits
            changerRole={(compte, fermer) => (
              <ChangerRole compte={compte} onClose={fermer} />
            )}
          />
        </Suspense>
      </CapabilityGate>
    </Shell>
  );
}
