'use client';

import { AppShell as Shell } from '@/app/_shell';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { Propositions } from '@/features/ai-insights/components/propositions';
import { CAPABILITY } from '@/lib/capabilities';

export default function PropositionsIaPage() {
  return (
    <Shell title="Propositions de l'assistant">
      <CapabilityGate capability={CAPABILITY.ANALYTICS_ADMIN}>
        <Propositions />
      </CapabilityGate>
    </Shell>
  );
}
