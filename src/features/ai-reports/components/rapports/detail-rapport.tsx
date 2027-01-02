'use client';

import { CheckCircle, FileText, Loader2, Pencil, Send } from 'lucide-react';
import { useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can';
import { useNotifications } from '@/components/ui/notifications';
import { CAPABILITY } from '@/lib/capabilities';
import { useReportProgress } from '@/stores/report-progress-store';

import { useApproveReport } from '../../api/approve-report';
import { REPORT_STATUS, type ReportDetail } from '../../types';
import {
  dateEtHeure,
  periodeDuRapport,
  titreDuRapport,
} from '../../utils/titre-rapport';
import { MarkdownContent } from '../markdown-content';

import { DiffuserRapport } from './diffuser-rapport';
import { EtatRapport } from './etat-rapport';
import { RejeterRapport } from './rejeter-rapport';
import { TelechargerRapport } from './telecharger-rapport';
import { ModifierTexte } from './texte-rapport';

/** Ce qui est ouvert sous le texte ou à sa place. Une seule chose à la fois. */
type Volet = 'texte' | 'rejet' | 'diffusion' | null;

/** Un rapport : son texte, sa relecture et sa diffusion. */
export function DetailRapport({ report }: { report: ReportDetail }) {
  const { addNotification } = useNotifications();
  const [volet, setVolet] = useState<Volet>(null);
  const fermer = () => setVolet(null);
  const progression = useReportProgress(report.id);
  const approbation = useApproveReport({
    mutationConfig: {
      onSuccess: () => {
        fermer();
        addNotification({ type: 'success', title: 'Rapport approuvé' });
      },
    },
  });

  const { status } = report;
  const aRelire = status === REPORT_STATUS.DRAFT;
  const rejete = status === REPORT_STATUS.REJECTED;

  return (
    <section
      aria-labelledby="titre-rapport"
      className="rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-start gap-3 border-b border-border px-6 py-5">
        <FileText
          className="mt-1 size-5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <h2 id="titre-rapport" className="text-lg font-semibold">
            {titreDuRapport(report.report_type)}{' '}
            {periodeDuRapport(report.filters)}
          </h2>
          <p className="mt-0.5 flex flex-wrap gap-x-4 text-[13px] text-muted-foreground">
            <span>
              Demandé par {report.requester_email ?? 'une tâche planifiée'}
            </span>
            <span>Créé le {dateEtHeure(report.created_at)}</span>
            {/* L'API ne dit pas qui a rejeté un rapport. */}
            {!rejete && (
              <span>
                Relu par {report.approved_by_email ?? 'personne encore'}
              </span>
            )}
          </p>
          {rejete && report.rejection_reason && (
            <p className="mt-1 whitespace-pre-wrap text-[13px]">
              <span className="font-semibold">Motif du rejet :</span>{' '}
              {report.rejection_reason}
            </p>
          )}
        </div>
        <EtatRapport status={status} />
      </div>

      <div className="flex max-w-[900px] flex-col gap-3.5 px-6 py-5">
        {status === REPORT_STATUS.PENDING && (
          <Bandeau ton="info" icone={Loader2}>
            {progression
              ? `${progression.label}…`
              : 'Rapport en cours. Cette page se met à jour seule.'}
          </Bandeau>
        )}
        {status === REPORT_STATUS.FAILED && (
          <Bandeau ton="anormal">
            Le rapport a échoué.
            {report.error_message ? ` ${report.error_message}` : ''}
          </Bandeau>
        )}
        {status === REPORT_STATUS.INTERRUPTED && (
          <Bandeau ton="anormal">
            Le rapport a été interrompu : aucun résultat n&apos;est enregistré.
          </Bandeau>
        )}

        {volet === 'texte' ? (
          <ModifierTexte
            reportId={report.id}
            texte={report.markdown ?? ''}
            onFermer={fermer}
          />
        ) : (
          report.markdown && (
            <>
              <h3 className="text-sm font-semibold text-muted-foreground">
                Texte du rapport
              </h3>
              <MarkdownContent content={report.markdown} />
            </>
          )
        )}
        {volet === 'rejet' && (
          <RejeterRapport reportId={report.id} onFermer={fermer} />
        )}
        {volet === 'diffusion' && (
          <DiffuserRapport reportId={report.id} onFermer={fermer} />
        )}
        {approbation.isError && (
          <Bandeau ton="anormal">
            {approbation.error.message ||
              "Le rapport n'a pas pu être approuvé."}
          </Bandeau>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border px-6 py-4 empty:hidden">
        {aRelire && (
          <Can permission="ai-reports:approve">
            {volet !== 'rejet' && (
              <Button
                variant="outline"
                disabled={volet === 'texte'}
                onClick={() => setVolet('rejet')}
              >
                Rejeter
              </Button>
            )}
            {volet !== 'texte' && (
              <Button variant="outline" onClick={() => setVolet('texte')}>
                <Pencil className="mr-1.5 size-4" aria-hidden="true" />
                Modifier le texte
              </Button>
            )}
          </Can>
        )}
        <span className="flex-1" />
        <TelechargerRapport report={report} />
        {aRelire && (
          <Can permission="ai-reports:approve">
            <Button
              disabled={volet !== null || approbation.isPending}
              onClick={() => approbation.mutate(report.id)}
            >
              <CheckCircle className="mr-1.5 size-4" aria-hidden="true" />
              Approuver
            </Button>
          </Can>
        )}
        {status === REPORT_STATUS.APPROVED && volet !== 'diffusion' && (
          <Can
            permission="ai-reports:deliver"
            capability={CAPABILITY.AI_REPORTS_DELIVER}
          >
            <Button onClick={() => setVolet('diffusion')}>
              <Send className="mr-1.5 size-4" aria-hidden="true" />
              Diffuser
            </Button>
          </Can>
        )}
      </div>
    </section>
  );
}
