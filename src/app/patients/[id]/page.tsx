'use client';

import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs/tabs';
import { paths } from '@/config/paths';
import { useDossierConducteur } from '@/features/drivers/api/get-dossier-conducteur';
import { usePatient } from '@/features/patients/api/get-patient';
import { typePatient } from '@/utils/fiche-patient';

import { EntetePatient } from './entete-patient';
import { OngletExamens } from './onglet-examens';
import { OngletIdentite } from './onglet-identite';

type Onglet = 'exams' | 'identite';

/** Anciens noms d'onglet, encore dans des liens et des favoris. */
const ONGLETS: Record<string, Onglet> = {
  exams: 'exams',
  examens: 'exams',
  'medical-history': 'exams',
  antecedents: 'exams',
  identite: 'identite',
  information: 'identite',
};

export default function PatientDetailPage() {
  return (
    <PageGardee
      titre="Patients"
      permission="patients:view"
      droit="patients.read"
    >
      <FichePatient />
    </PageGardee>
  );
}

function FichePatient() {
  const patientId = Number(useParams().id);
  const router = useRouter();
  const recherche = useSearchParams();
  const modifierDEmblee = recherche.get('edit') === 'true';
  const onglet: Onglet = modifierDEmblee
    ? 'identite'
    : (ONGLETS[recherche.get('tab') ?? ''] ?? 'exams');

  const {
    data: patient,
    isLoading,
    error,
    refetch,
  } = usePatient({ id: patientId });
  const conduite = useDossierConducteur(patient);

  if (isLoading) {
    return (
      <Shell title="Patients">
        <div role="status" className="flex h-64 items-center justify-center">
          <Loader2
            className="size-8 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
          <span className="sr-only">Chargement de la fiche</span>
        </div>
      </Shell>
    );
  }

  if (!patient) {
    const introuvable =
      !patientId || (error as { status?: number } | null)?.status === 404;
    return (
      <Shell title="Patients">
        <div className="flex flex-col items-start gap-4">
          <RetourAuxPatients />
          {introuvable ? (
            <Bandeau className="w-full">
              Cette fiche n&apos;existe pas, ou elle est à la corbeille.
            </Bandeau>
          ) : (
            <Bandeau
              ton="anormal"
              className="w-full"
              action={
                <Button variant="outline" onClick={() => void refetch()}>
                  Réessayer
                </Button>
              }
            >
              La fiche n&apos;a pas pu être chargée.
            </Bandeau>
          )}
        </div>
      </Shell>
    );
  }

  // Un dossier archivé laisse `has_driver` vrai : c'est alors un adulte.
  const estConducteur = conduite.dossier
    ? conduite.dossier.etat === 'actif'
    : Boolean(patient.has_driver);

  return (
    <Shell title="Patients">
      <div className="flex flex-col gap-4">
        <RetourAuxPatients />
        <EntetePatient
          patient={patient}
          type={typePatient({
            is_adult: patient.is_adult,
            has_driver: estConducteur,
          })}
        />
        <Tabs
          value={onglet}
          onValueChange={(suivant) =>
            router.replace(
              paths.patients.detail.getHref(patientId, suivant as Onglet),
              { scroll: false },
            )
          }
          className="gap-4"
        >
          <TabsList aria-label="Onglets de la fiche">
            <TabsTrigger value="exams">Examens</TabsTrigger>
            <TabsTrigger value="identite">Identité</TabsTrigger>
          </TabsList>
          <TabsContent value="exams">
            <OngletExamens patient={patient} estConducteur={estConducteur} />
          </TabsContent>
          {/* Gardé monté : changer d'onglet ne perd pas une saisie en cours. */}
          <TabsContent
            value="identite"
            forceMount
            hidden={onglet !== 'identite'}
          >
            <OngletIdentite
              patient={patient}
              dossier={conduite.dossier}
              dossierEnEchec={conduite.isError && !conduite.dossier}
              onRecharger={() => void conduite.refetch()}
              modifierDEmblee={modifierDEmblee}
            />
          </TabsContent>
        </Tabs>
      </div>
    </Shell>
  );
}

const RetourAuxPatients = () => (
  <Link
    href={paths.patients.list.getHref()}
    className="inline-flex min-h-6 items-center gap-1.5 self-start text-[13px] text-muted-foreground hover:text-foreground hover:underline"
  >
    <ArrowLeft className="size-4" aria-hidden="true" />
    Retour aux patients
  </Link>
);
