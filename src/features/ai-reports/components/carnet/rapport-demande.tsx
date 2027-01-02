'use client';

import { FileText } from 'lucide-react';

import { Can } from '@/components/ui/can';
import { LigneLien } from '@/components/ui/ligne-lien/ligne-lien';
import { paths } from '@/config/paths';

import { useReportPolling } from '../../hooks/use-report-polling';
import type { ReportArtifact } from '../../types';
import { titreDuRapport } from '../../utils/titre-rapport';
import { ReportStatusBadge } from '../report-status-badge';

function Ligne({ rapport }: { rapport: ReportArtifact }) {
  const { data } = useReportPolling(rapport.report_id);
  return (
    <LigneLien
      href={paths.aiReports.detail.getHref(rapport.report_id)}
      chevron
      className="grid-cols-[20px_minmax(0,1fr)_auto]"
    >
      <FileText className="size-4 text-muted-foreground" aria-hidden="true" />
      <span className="font-semibold">
        {titreDuRapport(data?.report_type ?? rapport.report_type)}
      </span>
      <ReportStatusBadge status={data?.status ?? rapport.status} />
    </LigneLien>
  );
}

/**
 * Rapport lancé pendant la réponse. Sans le droit de lire les rapports, on dit
 * seulement qu'il est demandé : ouvrir ou suivre son état serait refusé.
 */
export function RapportDemande({ rapport }: { rapport: ReportArtifact }) {
  return (
    <Can
      permission="ai-reports:view"
      fallback={
        <p className="text-[13px] text-muted-foreground">
          Rapport demandé. Un médecin le relit avant tout envoi.
        </p>
      }
    >
      <Ligne rapport={rapport} />
    </Can>
  );
}
