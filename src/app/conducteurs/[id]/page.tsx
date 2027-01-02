'use client';

import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { paths } from '@/config/paths';
import { useDriver } from '@/features/drivers/api/get-driver';

/**
 * Ancienne fiche conducteur, encore dans des favoris et des liens. Son adresse
 * porte le numéro du dossier conducteur, pas celui du patient : il faut le
 * demander à l'API avant de renvoyer vers la fiche du patient.
 */
export default function AncienneFicheConducteur() {
  return (
    <PageGardee
      titre="Patients"
      permission="patients:view"
      droit="patients.read"
    >
      <Renvoi />
    </PageGardee>
  );
}

function Renvoi() {
  const router = useRouter();
  const recherche = useSearchParams();
  const {
    data: driver,
    isError,
    error,
    refetch,
  } = useDriver(Number(useParams().id));
  const patientId = driver?.patient.id;
  const parametres = new URLSearchParams(
    ['tab', 'edit'].flatMap((cle) => {
      const valeur = recherche.get(cle);
      return valeur ? [[cle, valeur]] : [];
    }),
  ).toString();

  useEffect(() => {
    if (!patientId) return;
    const fiche = paths.patients.detail.getHref(patientId);
    router.replace(parametres ? `${fiche}?${parametres}` : fiche);
  }, [patientId, parametres, router]);

  const introuvable = (error as { status?: number } | null)?.status === 404;
  return (
    <Shell title="Patients">
      {isError ? (
        <Bandeau
          ton={introuvable ? 'alerte' : 'anormal'}
          action={
            introuvable ? (
              <Button variant="outline" asChild>
                <Link href={paths.patients.list.getHref()}>
                  Voir les patients
                </Link>
              </Button>
            ) : (
              <Button variant="outline" onClick={() => void refetch()}>
                Réessayer
              </Button>
            )
          }
        >
          {introuvable
            ? "Ce dossier conducteur n'existe plus, ou son statut a été retiré. Cherchez la personne dans Patients."
            : "La fiche n'a pas pu être chargée."}
        </Bandeau>
      ) : (
        <div role="status" className="flex h-64 items-center justify-center">
          <Loader2
            className="size-8 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
          <span className="sr-only">Ouverture de la fiche du patient</span>
        </div>
      )}
    </Shell>
  );
}
