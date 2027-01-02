import type { ComponentProps } from 'react';

import { Badge } from '@/components/ui/badge';

import {
  REPORT_STATUS,
  REPORT_STATUS_LABELS,
  type ReportStatus,
} from '../types';

const VARIANTES: Record<ReportStatus, ComponentProps<typeof Badge>['variant']> =
  {
    [REPORT_STATUS.PENDING]: 'neutre',
    [REPORT_STATUS.DRAFT]: 'alerte',
    [REPORT_STATUS.APPROVED]: 'succes',
    [REPORT_STATUS.REJECTED]: 'danger',
    [REPORT_STATUS.DELIVERED]: 'info',
    [REPORT_STATUS.FAILED]: 'danger',
    [REPORT_STATUS.INTERRUPTED]: 'danger',
  };

/** État d'un rapport. Un état inconnu, ajouté par l'API, s'affiche tel quel. */
export function ReportStatusBadge({ status }: { status: string }) {
  const connu = status as ReportStatus;
  return (
    <Badge variant={VARIANTES[connu] ?? 'neutre'}>
      {REPORT_STATUS_LABELS[connu] ?? status}
    </Badge>
  );
}
