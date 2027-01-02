'use client';

import { Eye, Loader2, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { CommentThread } from '@/features/exams/components/comment-thread';
import {
  type PatientExamsResponse,
  usePatientExams,
} from '@/features/patients/api/get-patient-exams';
import { AntecedentsPatient } from '@/features/patients/components/antecedents-patient';
import type { Patient } from '@/features/patients/types/types';
import { lienExamen, useDroitsExamen } from '@/lib/droits-examen';
import { jourEnClair } from '@/utils/fiche-patient';

const enUneListe = ({ adult, child }: PatientExamsResponse) =>
  [
    ...adult.map((examen) => ({ ...examen, estAdulte: true })),
    ...child.map((examen) => ({ ...examen, estAdulte: false })),
  ].sort((a, b) => b.created.localeCompare(a.created));

type LigneExamen = ReturnType<typeof enUneListe>[number];

interface OngletExamensProps {
  patient: Patient;
  estConducteur: boolean;
}

export function OngletExamens({ patient, estConducteur }: OngletExamensProps) {
  return (
    <div className="flex flex-col gap-4">
      <ListeExamens patient={patient} />
      <AntecedentsPatient
        patientId={patient.id}
        estConducteur={estConducteur}
      />
    </div>
  );
}

function ListeExamens({ patient }: { patient: Patient }) {
  const droits = useDroitsExamen();
  const { data, isLoading, isError, refetch } = usePatientExams({
    patientId: patient.id,
  });
  const [commente, setCommente] = useState<LigneExamen | null>(null);
  const examens = data && enUneListe(data);

  return (
    <section
      aria-labelledby="titre-examens"
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex items-start justify-between gap-4 px-4 py-3 sm:px-5">
        <div>
          <h2 id="titre-examens" className="text-[15px] font-semibold">
            Examens de {patient.full_name}
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Du plus récent au plus ancien
          </p>
        </div>
        {examens && (
          <p className="text-right text-[13px] text-muted-foreground">
            Examens{' '}
            <strong className="block text-lg font-semibold tabular-nums text-foreground">
              {examens.length}
            </strong>
          </p>
        )}
      </div>

      {isLoading ? (
        <div role="status" className="flex h-32 items-center justify-center">
          <Loader2
            className="size-6 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
          <span className="sr-only">Chargement des examens</span>
        </div>
      ) : isError && !examens ? (
        // Un échec n'est pas « aucun examen » : on risquerait un doublon.
        <Bandeau
          ton="anormal"
          className="m-4"
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Réessayer
            </Button>
          }
        >
          Impossible de charger les examens de ce patient. Cela ne signifie pas
          qu&apos;il n&apos;en a pas.
        </Bandeau>
      ) : !examens?.length ? (
        <EtatVide icone={Eye} className="border-t border-border">
          Aucun examen pour l&apos;instant.
        </EtatVide>
      ) : (
        <ul aria-labelledby="titre-examens">
          {examens.map((examen) => (
            <Examen
              key={`${examen.estAdulte}-${examen.id}`}
              examen={examen}
              droits={droits}
              onCommenter={() => setCommente(examen)}
            />
          ))}
        </ul>
      )}

      <Dialog
        open={commente !== null}
        onOpenChange={(ouvert) => !ouvert && setCommente(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-screen-sm">
          <DialogHeader>
            <DialogTitle>Commentaires</DialogTitle>
            <DialogDescription>
              Examen du {jourEnClair(commente?.created)}
            </DialogDescription>
          </DialogHeader>
          {commente && (
            <CommentThread
              examenType={commente.estAdulte ? 'adult' : 'child'}
              examenId={commente.id}
              sansTitre
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Examen({
  examen,
  droits,
  onCommenter,
}: {
  examen: LigneExamen;
  droits: ReturnType<typeof useDroitsExamen>;
  onCommenter: () => void;
}) {
  const termine = examen.is_completed;
  const jour = jourEnClair(examen.created);
  const reprendre = droits.saisir && termine === false;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border px-4 py-2.5 text-sm sm:px-5">
      <span className="rounded-md bg-surface-muted px-2 py-0.5 font-medium tabular-nums">
        {jour}
      </span>
      <span className="min-w-0 flex-1 truncate text-muted-foreground">
        {examen.site_libelle || 'Site non renseigné'}
      </span>
      {termine !== undefined && (
        <Badge variant={termine ? 'succes' : 'alerte'}>
          {termine ? 'Terminé' : 'En cours'}
        </Badge>
      )}
      <span className="ml-auto inline-flex items-center gap-1.5">
        <Button
          asChild
          variant={reprendre ? 'default' : 'outline'}
          className="w-28"
        >
          <Link
            href={lienExamen({ ...examen, termine }, droits.voirConclusion)}
            aria-label={`${reprendre ? 'Reprendre' : 'Ouvrir'} l'examen du ${jour}`}
          >
            {reprendre ? 'Reprendre' : 'Ouvrir'}
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Commentaires de l'examen du ${jour}`}
          onClick={onCommenter}
        >
          <MessageSquare aria-hidden="true" />
        </Button>
      </span>
    </li>
  );
}
