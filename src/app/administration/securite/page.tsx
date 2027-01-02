'use client';

import { AppShell as Shell } from '@/app/_shell';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { JournalSecurite } from '@/features/administration/components/journaux/journal-securite';
import { CAPABILITY } from '@/lib/capabilities';

export default function AdministrationSecurityPage() {
  return (
    <Shell title="Journal de sécurité">
      <CapabilityGate capability={CAPABILITY.SECURITY_AUDIT_VIEW}>
        <JournalSecurite />
      </CapabilityGate>
    </Shell>
  );
}
