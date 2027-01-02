'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Badge } from '@/components/ui/badge';
import { Cannot } from '@/components/ui/can/can';
import { paths } from '@/config/paths';
import { ReglagesAgenda } from '@/features/appointments/components/reglages-agenda';
import { CAPABILITY } from '@/lib/capabilities';

export default function ReglagesAgendaPage() {
  return (
    <PageGardee
      titre="Réglages de l'agenda"
      permission="settings:view"
      droit="config.view"
    >
      <Shell title="Réglages de l'agenda">
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={paths.rdv.staff.agenda.getHref()}
              className="inline-flex min-h-6 items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Retour aux rendez-vous
            </Link>
            <Cannot capability={CAPABILITY.CONFIG_MANAGE}>
              <Badge variant="neutre" className="whitespace-normal">
                Consultation seule : l&apos;administrateur modifie ces réglages
              </Badge>
            </Cannot>
          </div>
          <ReglagesAgenda />
        </div>
      </Shell>
    </PageGardee>
  );
}
