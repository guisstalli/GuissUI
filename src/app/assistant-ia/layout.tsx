'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Button } from '@/components/ui/button';
import { paths } from '@/config/paths';
import { BoutonMemoireAssistant } from '@/features/ai-reports/components/carnet/memoire-assistant';
import { CAPABILITY } from '@/lib/capabilities';

/** Cadre commun au nouveau carnet et à un carnet déjà commencé. */
export default function AssistantIaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // `capability` explicite : le serveur garde la conversation par son propre
  // droit, distinct de la génération de rapports.
  return (
    <PageGardee
      titre="Assistant"
      droit={CAPABILITY.AI_CHAT_ACCESS}
      permission="ai-reports:generate"
      capability={CAPABILITY.AI_CHAT_ACCESS}
    >
      <Shell
        title="Assistant"
        info="Chiffres d'ensemble · ne répond pas sur un patient nommé"
        headerActions={
          <div className="flex items-center gap-1">
            <BoutonMemoireAssistant />
            <Button asChild variant="ghost" size="sm">
              <Link href={paths.aiReports.chat.getHref()}>
                <Plus className="mr-1.5 size-4" aria-hidden="true" />
                Nouveau carnet
              </Link>
            </Button>
          </div>
        }
      >
        <div className="flex h-full min-h-0 flex-col">{children}</div>
      </Shell>
    </PageGardee>
  );
}
