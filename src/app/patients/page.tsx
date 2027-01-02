'use client';

import { Loader2, Plus, Search, Trash2, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { NouveauPatientDialog } from '@/app/nouveau-patient-dialog';
import { Badge } from '@/components/ui/badge/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can/can';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Initiales } from '@/components/ui/initiales/initiales';
import { Input } from '@/components/ui/input';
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
import { useDeletePatient } from '@/features/patients/api/delete-patient';
import { usePatients } from '@/features/patients/api/get-patients';
import { SEX_LABELS } from '@/features/patients/types/schemas';
import type { PatientsQueryParams } from '@/features/patients/types/types';
import { useDebounce } from '@/hooks/use-debounce';
import {
  AGE_FORMULAIRE_ADULTE,
  jourEnClair,
  LIBELLE_TYPE,
  masquerTelephone,
  typePatient,
  type TypePatient,
} from '@/utils/fiche-patient';
import { prendreFocus } from '@/utils/prendre-focus';

const PAR_PAGE = 12;

const TUILES: {
  type: TypePatient;
  titre: string;
  sousTexte: string;
  filtre: PatientsQueryParams;
}[] = [
  {
    type: 'adulte',
    titre: 'Adultes',
    sousTexte: `${AGE_FORMULAIRE_ADULTE} ans et plus`,
    filtre: { is_adult: true, is_driver: false },
  },
  {
    type: 'enfant',
    titre: 'Enfants',
    sousTexte: `moins de ${AGE_FORMULAIRE_ADULTE} ans`,
    filtre: { is_adult: false },
  },
  {
    type: 'conducteur',
    titre: 'Conducteurs',
    sousTexte: 'avec un permis enregistré',
    filtre: { is_driver: true },
  },
];

/** `adult` et `child` : anciennes adresses, gardées dans des favoris. */
const TYPE_DEPUIS_ADRESSE: Record<string, TypePatient> = {
  adulte: 'adulte',
  enfant: 'enfant',
  conducteur: 'conducteur',
  adult: 'adulte',
  child: 'enfant',
};

export default function PatientsPage() {
  return (
    <PageGardee
      titre="Patients"
      permission="patients:view"
      droit="patients.read"
    >
      <ListePatients />
    </PageGardee>
  );
}

function ListePatients() {
  const router = useRouter();
  const type =
    TYPE_DEPUIS_ADRESSE[useSearchParams().get('type') ?? ''] ?? 'adulte';
  const [nouveau, setNouveau] = useState(false);
  const [saisie, setSaisie] = useState('');
  const [page, setPage] = useState(1);
  const [aSupprimer, setASupprimer] = useState<{
    id: number;
    nom: string;
  } | null>(null);

  const recherche = useDebounce(saisie.trim());
  // Une recherche porte sur les trois types à la fois : le type se lit alors
  // sur la ligne, et aucune tuile n'est choisie.
  const partout = saisie.trim() !== '';
  const tuile = TUILES.find((t) => t.type === type) ?? TUILES[0];

  const { data, isLoading, isError, isFetching, refetch } = usePatients({
    params: {
      ...(recherche ? { search: recherche } : tuile.filtre),
      limit: PAR_PAGE,
      offset: (page - 1) * PAR_PAGE,
    },
  });
  const supprimer = useDeletePatient({
    mutationConfig: { onSuccess: () => setASupprimer(null) },
  });

  const patients = data?.results ?? [];
  const total = data?.count;
  const pages = Math.ceil((total ?? 0) / PAR_PAGE);
  // La dernière fiche d'une page vient de partir : on recule d'une page.
  if (page > 1 && data && patients.length === 0) setPage(page - 1);

  const choisirType = (suivant: TypePatient) => {
    setSaisie('');
    setPage(1);
    setASupprimer(null);
    router.replace(paths.patients.list.getHref(suivant), { scroll: false });
  };

  return (
    <Shell
      title="Patients"
      headerActions={
        <Can permission="patients:create">
          <Button onClick={() => setNouveau(true)}>
            <Plus aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Nouveau patient</span>
          </Button>
        </Can>
      }
    >
      <div className="flex flex-col gap-4">
        <div
          role="group"
          aria-label="Type de patient"
          className="grid grid-cols-3 gap-2 sm:gap-5"
        >
          {TUILES.map((t) => (
            <TuileType
              key={t.type}
              tuile={t}
              actif={!partout && t.type === type}
              onClick={() => choisirType(t.type)}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-[360px]">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Nom ou téléphone"
              placeholder="Nom ou téléphone"
              className="pl-8"
              value={saisie}
              onChange={(e) => {
                setSaisie(e.target.value);
                setPage(1);
                setASupprimer(null);
              }}
            />
          </div>
          <span
            role="status"
            className="text-[13px] tabular-nums text-muted-foreground"
          >
            {total !== undefined &&
              `${total} ${total > 1 ? 'patients' : 'patient'}`}
          </span>
          <Can permission="patients:delete">
            <Link
              href={paths.patients.trash.getHref()}
              className="ml-auto inline-flex min-h-6 items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground hover:underline"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Corbeille
            </Link>
          </Can>
        </div>

        {aSupprimer && (
          <div
            role="alertdialog"
            aria-labelledby="titre-suppression"
            className="flex flex-wrap items-center gap-3 rounded-xl border border-danger bg-card px-4 py-3 shadow-sm"
          >
            <p
              id="titre-suppression"
              className="min-w-0 flex-1 text-sm font-medium"
            >
              Mettre la fiche de {aSupprimer.nom} à la corbeille ?
            </p>
            <Button
              variant="outline"
              ref={prendreFocus}
              onClick={() => setASupprimer(null)}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              isLoading={supprimer.isPending}
              disabled={supprimer.isPending}
              onClick={() => supprimer.mutate(aSupprimer.id)}
            >
              Mettre à la corbeille
            </Button>
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          {isLoading ? (
            <div
              role="status"
              className="flex h-64 items-center justify-center"
            >
              <Loader2
                className="size-8 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
              <span className="sr-only">Chargement des patients</span>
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
              Les patients n&apos;ont pas pu être chargés.
            </Bandeau>
          ) : patients.length === 0 ? (
            <EtatVide icone={User}>
              {partout
                ? `Aucun patient ne correspond à « ${saisie.trim()} ».`
                : 'Aucune fiche dans cette liste.'}
            </EtatVide>
          ) : (
            <Table>
              <caption className="sr-only">
                Patients — {partout ? 'résultats de la recherche' : tuile.titre}
              </caption>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4 sm:pl-5">Nom complet</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="hidden md:table-cell">
                    Téléphone
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">Âge</TableHead>
                  <TableHead className="hidden md:table-cell">Sexe</TableHead>
                  <TableHead className="hidden lg:table-cell">
                    Date de création
                  </TableHead>
                  <TableHead className="pr-4 text-right sm:pr-5">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.map((patient) => {
                  const typeLigne = typePatient(patient);
                  const fiche = paths.patients.detail.getHref(patient.id);
                  return (
                    <TableRow key={patient.id} className="h-[52px]">
                      <TableCell className="pl-4 sm:pl-5">
                        <Link
                          href={fiche}
                          className="inline-flex items-center gap-2.5 font-medium hover:underline"
                        >
                          <Initiales
                            nom={patient.full_name}
                            type={typeLigne}
                            className="hidden sm:inline-flex"
                          />
                          {patient.full_name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant={typeLigne}>
                          {LIBELLE_TYPE[typeLigne]}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap tabular-nums text-muted-foreground md:table-cell">
                        {masquerTelephone(patient.phone_number)}
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                        {patient.date_naissance_approximative && 'environ '}
                        {patient.age} ans
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">
                        {SEX_LABELS[patient.sex]}
                      </TableCell>
                      <TableCell className="hidden tabular-nums text-muted-foreground lg:table-cell">
                        {jourEnClair(patient.created)}
                      </TableCell>
                      <TableCell className="pr-4 text-right sm:pr-5">
                        <span className="inline-flex items-center gap-2">
                          <Button
                            variant="outline"
                            asChild
                            className="hidden w-24 sm:inline-flex"
                          >
                            <Link
                              href={fiche}
                              aria-label={`Ouvrir la fiche de ${patient.full_name}`}
                            >
                              Ouvrir
                            </Link>
                          </Button>
                          <Can permission="patients:delete">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Mettre la fiche de ${patient.full_name} à la corbeille`}
                              onClick={() =>
                                setASupprimer({
                                  id: patient.id,
                                  nom: patient.full_name,
                                })
                              }
                            >
                              <Trash2
                                className="text-danger"
                                aria-hidden="true"
                              />
                            </Button>
                          </Can>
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
        </div>
      </div>

      <NouveauPatientDialog open={nouveau} onOpenChange={setNouveau} />
    </Shell>
  );
}

/**
 * Le chiffre compte toute la base : l'API ne sait pas encore compter les
 * patients « vus en 4 semaines ». Un échec affiche « — », jamais zéro.
 */
function TuileType({
  tuile,
  actif,
  onClick,
}: {
  tuile: (typeof TUILES)[number];
  actif: boolean;
  onClick: () => void;
}) {
  const { data, isPending } = usePatients({
    params: { ...tuile.filtre, limit: 1, offset: 0 },
  });
  return (
    <Chiffre
      valeur={data?.count ?? (isPending ? '…' : undefined)}
      libelle={tuile.titre}
      sousTexte={tuile.sousTexte}
      actif={actif}
      onClick={onClick}
      className="px-3 sm:px-5"
    />
  );
}
