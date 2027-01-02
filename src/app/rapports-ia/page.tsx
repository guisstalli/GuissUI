'use client';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Can } from '@/components/ui/can';
import { GenererRapport } from '@/features/ai-reports/components/rapports/generer-rapport';
import { ListeRapports } from '@/features/ai-reports/components/rapports/liste-rapports';
import { useActiveSites } from '@/features/sites/api/get-active-sites';
import { CAPABILITY } from '@/lib/capabilities';

function Generer() {
  const sites = useActiveSites();
  return (
    <GenererRapport
      sites={(sites.data ?? []).flatMap(({ id, libelle }) =>
        id === undefined ? [] : [{ id, libelle }],
      )}
    />
  );
}

export default function RapportsIaPage() {
  return (
    <PageGardee
      titre="Rapports IA"
      droit={CAPABILITY.AI_REPORTS_VIEW}
      permission="ai-reports:view"
    >
      <Shell title="Rapports IA">
        <ListeRapports
          action={
            <Can
              permission="ai-reports:generate"
              capability={CAPABILITY.AI_REPORTS_GENERATE}
            >
              <Generer />
            </Can>
          }
        />
      </Shell>
    </PageGardee>
  );
}
