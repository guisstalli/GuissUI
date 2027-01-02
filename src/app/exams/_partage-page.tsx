/* eslint-disable check-file/filename-naming-convention */
'use client';

import { useParams } from 'next/navigation';

import { AppShell } from '@/app/_shell';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { GardeNavigationDialog } from '@/components/ui/garde-navigation/garde-navigation-dialog';
import { Spinner } from '@/components/ui/spinner';
import { paths } from '@/config/paths';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { useAdultExam } from '@/features/exams/api/adult/get-adult-exams';
import { useChildExam } from '@/features/exams/api/child/get-child-exams';
import type { ShareExamType } from '@/features/exams/api/create-share-link';
import { PartageExamen } from '@/features/exams/components/partage-examen';
import { conclusionEstAValider } from '@/features/exams/utils/conclusion-status';
import { CAPABILITY } from '@/lib/capabilities';

function Contenu({
  type,
  examId,
  retourHref,
}: {
  type: ShareExamType;
  examId: number;
  retourHref: string;
}) {
  const adulte = useAdultExam({ id: examId, enabled: type === 'adulte' });
  const enfant = useChildExam({ id: examId, enabled: type === 'enfant' });
  const {
    data: examen,
    isError,
    refetch,
  } = type === 'adulte' ? adulte : enfant;

  if (isError) {
    return (
      <Bandeau
        ton="anormal"
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
          >
            Réessayer
          </Button>
        }
      >
        L&apos;examen n&apos;a pas pu être chargé.
      </Bandeau>
    );
  }
  if (!examen) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size="lg" />
      </div>
    );
  }
  if (examen.patient.has_driver) {
    return (
      <EtatVide>L&apos;examen d&apos;un conducteur ne se partage pas.</EtatVide>
    );
  }
  if (!examen.is_completed) {
    return <EtatVide>Terminez l&apos;examen avant de le partager.</EtatVide>;
  }

  const { patient, site } = examen;
  const date = new Date(examen.created).toLocaleDateString('fr-FR');
  return (
    <PartageExamen
      type={type}
      examId={examId}
      examen={`${patient.name} ${patient.last_name}, examen du ${date}${site?.libelle ? ` à ${site.libelle}` : ''}`}
      telephone={patient.phone_number}
      conclusionAValider={conclusionEstAValider(
        examen.clinical_examen?.conclusion,
      )}
      retourHref={retourHref}
    />
  );
}

export function PartagePage({ type }: { type: ShareExamType }) {
  const { id } = useParams<{ id: string }>();
  const examId = Number(id);
  const retourHref =
    paths.exams[type === 'adulte' ? 'adult' : 'child'].conclusion.getHref(id);

  return (
    <AppShell
      title="Partager un examen"
      fil={[{ libelle: 'Conclusion', href: retourHref }]}
    >
      <CapabilityGate capability={CAPABILITY.PATIENTS_EGRESS}>
        <Contenu type={type} examId={examId} retourHref={retourHref} />
      </CapabilityGate>
      <GardeNavigationDialog />
    </AppShell>
  );
}
