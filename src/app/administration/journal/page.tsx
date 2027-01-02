'use client';

import { AppShell as Shell } from '@/app/_shell';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { JournalModifications } from '@/features/administration/components/journaux/journal-modifications';
import { CAPABILITY } from '@/lib/capabilities';

/** Qui a modifié quelle valeur. Les dossiers ouverts sont dans un autre journal. */
export default function AdministrationJournalPage() {
  return (
    <Shell title="Journal des modifications">
      <CapabilityGate capability={CAPABILITY.SECURITY_AUDIT_VIEW}>
        <JournalModifications />
      </CapabilityGate>
    </Shell>
  );
}
