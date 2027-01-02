'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';
import { DetailRapport } from '@/features/ai-reports/components/rapports/detail-rapport';
import { useReportPolling } from '@/features/ai-reports/hooks/use-report-polling';
import { CAPABILITY } from '@/lib/capabilities';

function Rapport() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const valide = Number.isInteger(id) && id > 0;
  const { data, isLoading, isError, refetch } = useReportPolling(
    valide ? id : null,
  );

  if (data) return <DetailRapport key={id} report={data} />;
  if (isLoading) return <Skeleton className="h-96 rounded-xl" />;
  return (
    <Bandeau
      ton="anormal"
      action={
        isError && (
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Réessayer
          </Button>
        )
      }
    >
      Rapport introuvable, ou fermé à votre compte.
    </Bandeau>
  );
}

export default function RapportIaDetailPage() {
  return (
    <PageGardee
      titre="Rapports IA"
      droit={CAPABILITY.AI_REPORTS_VIEW}
      permission="ai-reports:view"
    >
      <Shell title="Rapports IA">
        <div className="flex flex-col gap-4">
          <Button asChild variant="ghost" size="sm" className="w-fit">
            <Link href={paths.aiReports.list.getHref()}>
              <ArrowLeft className="mr-1.5 size-4" aria-hidden="true" />
              Retour aux rapports
            </Link>
          </Button>
          <Rapport />
        </div>
      </Shell>
    </PageGardee>
  );
}
