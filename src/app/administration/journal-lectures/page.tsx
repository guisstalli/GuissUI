'use client';

import { AppShell as Shell } from '@/app/_shell';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { ReadLogViewer } from '@/features/administration/components/read-log-viewer';
import { CAPABILITY } from '@/lib/capabilities';

/**
 * Journal des lectures — qui a ouvert quel dossier, examen ou conducteur.
 *
 * Troisième journal : le journal de sécurité trace les connexions et les
 * refus, le journal des modifications trace les valeurs changées. Celui-ci
 * trace les CONSULTATIONS, identité du patient comprise ; il est réservé à
 * l'ADMIN et au SUPERUSER.
 */
export default function AdministrationJournalLecturesPage() {
  return (
    <Shell title="Journal des lectures">
      <CapabilityGate capability={CAPABILITY.LOGS_READS_VIEW}>
        <ReadLogViewer />
      </CapabilityGate>
    </Shell>
  );
}
