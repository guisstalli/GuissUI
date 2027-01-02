'use client';

import { ArrowLeft, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Badge } from '@/components/ui/badge/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Initiales } from '@/components/ui/initiales/initiales';
import { PiedPages } from '@/components/ui/pied-pages/pied-pages';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';
import { paths } from '@/config/paths';
import {
  useHardDeletePatient,
  useRestorePatient,
} from '@/features/patients/api/delete-patient';
import { useDeletedPatients } from '@/features/patients/api/get-patients';
import type { PatientList } from '@/features/patients/types/types';
import { useMyCapabilities } from '@/lib/capabilities';
import { jourEnClair, LIBELLE_TYPE, typePatient } from '@/utils/fiche-patient';

const PAR_PAGE = 12;

export default function CorbeillePatientsPage() {
  return (
    <PageGardee
      titre="Patients"
      permission="patients:view-deleted"
      droit="patients.delete"
    >
      <Corbeille />
    </PageGardee>
  );
}

function Corbeille() {
  const [page, setPage] = useState(1);
  const [aEffacer, setAEffacer] = useState<PatientList | null>(null);
  const { data, isLoading, isError, isFetching, refetch } = useDeletedPatients({
    limit: PAR_PAGE,
    offset: (page - 1) * PAR_PAGE,
  });
  const restaurer = useRestorePatient();
  // Aucune capacité ne couvre l'effacement définitif : le serveur ne le
  // réserve qu'au super-utilisateur par ce drapeau.
  const { data: droits } = useMyCapabilities();
  const peutEffacer = droits?.is_superuser ?? false;

  const fiches = data?.results ?? [];
  const total = data?.count;
  const pages = Math.ceil((total ?? 0) / PAR_PAGE);
  // La dernière fiche d'une page vient de partir : on recule d'une page.
  if (page > 1 && data && fiches.length === 0) setPage(page - 1);

  return (
    <Shell title="Patients">
      <div className="flex flex-col gap-4">
        <Link
          href={paths.patients.list.getHref()}
          className="inline-flex min-h-6 items-center gap-1.5 self-start text-xs hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Retour aux patients
        </Link>

        <section
          aria-labelledby="titre-corbeille"
          className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
        >
          <div className="flex items-center gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0 flex-1">
              <h2 id="titre-corbeille" className="text-[15px] font-semibold">
                Corbeille
              </h2>
              <p className="text-xs text-muted-foreground">
                Fiches mises à la corbeille, restaurables
              </p>
            </div>
            {total !== undefined && (
              <p className="text-xs text-muted-foreground">
                Fiches{' '}
                <strong className="text-sm tabular-nums text-foreground">
                  {total}
                </strong>
              </p>
            )}
          </div>

          {aEffacer && (
            <EffacementDefinitif
              key={aEffacer.id}
              patient={aEffacer}
              onFerme={() => setAEffacer(null)}
            />
          )}

          {isLoading ? (
            <div
              role="status"
              className="flex h-48 items-center justify-center"
            >
              <Loader2
                className="size-8 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
              <span className="sr-only">Chargement de la corbeille</span>
            </div>
          ) : isError ? (
            <Bandeau
              ton="anormal"
              className="m-4"
              action={
                <Button variant="outline" onClick={() => void refetch()}>
                  Réessayer
                </Button>
              }
            >
              La corbeille n&apos;a pas pu être chargée.
            </Bandeau>
          ) : fiches.length === 0 ? (
            <EtatVide icone={Trash2} className="py-14">
              <p className="font-medium text-foreground">
                La corbeille est vide
              </p>
              <p>Les fiches mises à la corbeille apparaîtront ici.</p>
            </EtatVide>
          ) : (
            <Table>
              <caption className="sr-only">
                Fiches de patients mises à la corbeille
              </caption>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Nom complet</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Supprimée le
                  </TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fiches.map((patient) => {
                  const type = typePatient(patient);
                  return (
                    <TableRow key={patient.id} className="h-[52px]">
                      <TableCell className="pl-5 font-medium">
                        <span className="inline-flex items-center gap-2.5">
                          <Initiales
                            nom={patient.full_name}
                            type={type}
                            className="hidden sm:inline-flex"
                          />
                          {patient.full_name}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={type}>{LIBELLE_TYPE[type]}</Badge>
                      </TableCell>
                      <TableCell className="hidden tabular-nums text-muted-foreground sm:table-cell">
                        {jourEnClair(patient.deleted_at) || '—'}
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <span className="inline-flex flex-wrap items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            aria-label={`Restaurer la fiche de ${patient.full_name}`}
                            disabled={restaurer.isPending}
                            onClick={() => restaurer.mutate(patient.id)}
                          >
                            <RotateCcw aria-hidden="true" />
                            Restaurer
                          </Button>
                          {peutEffacer && (
                            <Button
                              variant="ghost"
                              className="text-danger hover:text-danger"
                              aria-label={`Supprimer définitivement la fiche de ${patient.full_name}`}
                              onClick={() => setAEffacer(patient)}
                            >
                              <Trash2 aria-hidden="true" />
                              <span className="hidden md:inline">
                                Supprimer définitivement
                              </span>
                            </Button>
                          )}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
          <PiedPages
            page={page}
            pages={pages}
            enCours={isFetching}
            onPrecedent={() => setPage((p) => p - 1)}
            onSuivant={() => setPage((p) => p + 1)}
          />
        </section>
      </div>
    </Shell>
  );
}

/** Il faut réécrire le nom : un clic de trop ne suffit pas à tout effacer. */
function EffacementDefinitif({
  patient,
  onFerme,
}: {
  patient: PatientList;
  onFerme: () => void;
}) {
  const [nom, setNom] = useState('');
  const [erreur, setErreur] = useState('');
  const effacer = useHardDeletePatient({
    mutationConfig: { onSuccess: onFerme },
  });

  const confirmer = (e: FormEvent) => {
    e.preventDefault();
    if (nom.trim().toLowerCase() !== patient.full_name.trim().toLowerCase()) {
      setErreur(`Écrivez exactement « ${patient.full_name} ».`);
      return;
    }
    effacer.mutate(patient.id);
  };

  return (
    <form
      role="alertdialog"
      aria-labelledby="titre-effacement"
      aria-describedby="effet-effacement"
      onSubmit={confirmer}
      className="flex flex-col gap-2.5 border-b border-danger bg-danger-subtle px-5 py-3.5"
    >
      <h3 id="titre-effacement" className="text-[15px] font-semibold">
        Supprimer définitivement la fiche de {patient.full_name} ?
      </h3>
      <p id="effet-effacement" className="text-sm">
        La fiche et tous ses examens seront effacés, sans retour possible.
      </p>
      <ChampSaisie
        libelle={`Pour confirmer, écrivez « ${patient.full_name} »`}
        valeur={nom}
        onChange={(valeur) => {
          setNom(valeur);
          setErreur('');
        }}
        erreur={erreur}
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onFerme}>
          Annuler
        </Button>
        <Button
          type="submit"
          variant="destructive"
          isLoading={effacer.isPending}
          disabled={effacer.isPending}
        >
          Supprimer définitivement
        </Button>
      </div>
    </form>
  );
}
