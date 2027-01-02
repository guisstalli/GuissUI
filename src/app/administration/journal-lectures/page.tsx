'use client';

import { AppShell as Shell } from '@/app/_shell';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { JournalLectures } from '@/features/administration/components/journaux/journal-lectures';
import { CAPABILITY } from '@/lib/capabilities';

/** Qui a ouvert quel dossier, identité du patient comprise. */
export default function AdministrationJournalLecturesPage() {
  return (
    <Shell title="Journal des lectures">
      <CapabilityGate capability={CAPABILITY.LOGS_READS_VIEW}>
        <JournalLectures />
      </CapabilityGate>
    </Shell>
  );
}
