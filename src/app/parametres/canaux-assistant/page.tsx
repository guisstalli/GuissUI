'use client';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Canaux } from '@/features/agent-channels/components/canaux';
import { useUser } from '@/lib/auth';

export default function CanauxAssistantPage() {
  const { user } = useUser();
  return (
    <PageGardee
      titre="Canaux IA"
      droit="access.administration"
      permission="admin:agent-channels"
    >
      <Shell title="Canaux IA">
        <Canaux monAdresse={user?.email} />
      </Shell>
    </PageGardee>
  );
}
