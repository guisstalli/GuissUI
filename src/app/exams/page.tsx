'use client';

import dayjs from 'dayjs';
import { ClipboardList, Loader2, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { BoutonSupprimerExamen } from '@/app/delete-exam-dialog';
import { BoutonModifierSite } from '@/app/edit-exam-site-dialog';
import { Badge } from '@/components/ui/badge/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Can } from '@/components/ui/can/can';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Initiales } from '@/components/ui/initiales/initiales';
import { Input } from '@/components/ui/input';
import { PiedPages } from '@/components/ui/pied-pages/pied-pages';
import { Segments } from '@/components/ui/segments/segments';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';
import {
  type DebutPage,
  type ExamenListe,
  useListeExamens,
} from '@/features/exams/api/liste-examens';
import { useDebounce } from '@/hooks/use-debounce';
import { lienExamen, useDroitsExamen } from '@/lib/droits-examen';
import {
  jourEnClair,
  LIBELLE_TYPE,
  type TypePatient,
} from '@/utils/fiche-patient';

const PAR_PAGE = 12;
const JOURS = 28;
const PERIODE = '4 dernières semaines';

type Choix = TypePatient | 'tous';
type Etat = 'tous' | 'cours' | 'fini';

const TYPES: { valeur: Choix; libelle: string }[] = [
  { valeur: 'tous', libelle: 'Tous' },
  { valeur: 'adulte', libelle: 'Adultes' },
  { valeur: 'enfant', libelle: 'Enfants' },
  { valeur: 'conducteur', libelle: 'Conducteurs' },
];
const PREMIERE: DebutPage[] = [{}];

export default function ExamensPage() {
  return (
    <PageGardee titre="Examens" permission="exams:view" droit="exams.read">
      <ListeExamens />
    </PageGardee>
  );
}

function ListeExamens() {
  const router = useRouter();
  const adresse = useSearchParams();
  const type =
    TYPES.find(({ valeur }) => valeur === adresse.get('type'))?.valeur ??
    'tous';
  const etatDemande = adresse.get('etat');
  const etat: Etat =
    etatDemande === 'cours' || etatDemande === 'fini' ? etatDemande : 'tous';

  const [saisie, setSaisie] = useState('');
  // Une entrée par page déjà vue : le début de chaque liste fusionnée.
  const [debuts, setDebuts] = useState(PREMIERE);
  const recherche = useDebounce(saisie.trim());

  const { data, isLoading, isError, isFetching, refetch } = useListeExamens(
    {
      type: type === 'tous' ? undefined : type,
      termine: etat === 'tous' ? undefined : etat === 'fini',
      recherche: recherche || undefined,
      // On cherche une personne, pas une période : toute la base alors.
      depuis: recherche
        ? undefined
        : dayjs().subtract(JOURS, 'day').format('YYYY-MM-DD'),
    },
    debuts[debuts.length - 1],
    PAR_PAGE,
  );

  const allerA = (suite: { type?: Choix; etat?: Etat }) => {
    const choix = { type, etat, ...suite };
    const params = new URLSearchParams();
    if (choix.type !== 'tous') params.set('type', choix.type);
    if (choix.etat !== 'tous') params.set('etat', choix.etat);
    setDebuts(PREMIERE);
    router.replace(params.size ? `/exams?${params}` : '/exams', {
      scroll: false,
    });
  };

  const chiffres = data && {
    tous: data.enCours + data.termines,
    cours: data.enCours,
    fini: data.termines,
  };
  const periode = recherche ? 'toutes dates, selon la recherche' : PERIODE;
  const cartes: { etat: Etat; titre: string }[] = [
    { etat: 'tous', titre: 'Tous les examens' },
    { etat: 'cours', titre: 'En cours' },
    { etat: 'fini', titre: 'Terminé' },
  ];
  const examens = data?.examens ?? [];

  return (
    <Shell title="Examens">
      <div className="flex flex-col gap-4">
        <div
          role="group"
          aria-label="État des examens"
          className="grid grid-cols-3 gap-2 sm:gap-5"
        >
          {cartes.map((carte) => (
            <Chiffre
              key={carte.etat}
              valeur={chiffres?.[carte.etat] ?? (isLoading ? '…' : undefined)}
              libelle={carte.titre}
              sousTexte={periode}
              actif={etat === carte.etat}
              onClick={() => allerA({ etat: carte.etat })}
              className="px-3 sm:px-5"
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Segments
            libelle="Type de patient"
            options={TYPES}
            valeur={type}
            onChange={(valeur) => allerA({ type: valeur })}
          />
          <div className="relative w-full sm:ml-auto sm:w-[280px]">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Nom du patient"
              placeholder="Nom du patient"
              className="pl-8"
              value={saisie}
              onChange={(e) => {
                setSaisie(e.target.value);
                setDebuts(PREMIERE);
              }}
            />
          </div>
        </div>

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
              <span className="sr-only">Chargement des examens</span>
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
              Les examens n&apos;ont pas pu être chargés.
            </Bandeau>
          ) : examens.length === 0 ? (
            <EtatVide icone={ClipboardList}>
              {recherche
                ? `Aucun examen ne correspond à « ${recherche} ».`
                : 'Aucun examen dans cette liste sur les 4 dernières semaines.'}
            </EtatVide>
          ) : (
            <Table>
              <caption className="sr-only">
                Examens, du plus récent au plus ancien
              </caption>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4 sm:pl-5">Date</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead className="hidden sm:table-cell">Type</TableHead>
                  <TableHead className="hidden md:table-cell">Site</TableHead>
                  <TableHead className="hidden sm:table-cell">État</TableHead>
                  <TableHead className="pr-4 text-right sm:pr-5">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {examens.map((examen) => (
                  <LigneExamen
                    key={`${examen.type}-${examen.id}`}
                    examen={examen}
                  />
                ))}
              </TableBody>
            </Table>
          )}
          <PiedPages
            page={debuts.length}
            pages={Math.ceil((chiffres?.[etat] ?? 0) / PAR_PAGE)}
            enCours={isFetching}
            onPrecedent={() => setDebuts(debuts.slice(0, -1))}
            onSuivant={() => data && setDebuts([...debuts, data.suivante])}
          />
        </div>
      </div>
    </Shell>
  );
}

function LigneExamen({ examen }: { examen: ExamenListe }) {
  const droits = useDroitsExamen();
  const estAdulte = examen.type !== 'enfant';
  const reprendre = droits.saisir && !examen.termine;
  const adresse = lienExamen(
    { id: examen.id, estAdulte, termine: examen.termine },
    droits.voirConclusion,
  );
  const etat = (
    <Badge variant={examen.termine ? 'succes' : 'alerte'}>
      {examen.termine ? 'Terminé' : 'En cours'}
    </Badge>
  );
  return (
    <TableRow className="h-[52px]">
      <TableCell className="whitespace-nowrap pl-4 tabular-nums sm:pl-5">
        {jourEnClair(examen.created)}
      </TableCell>
      <TableCell>
        <Link
          href={adresse}
          className="inline-flex items-center gap-2.5 font-medium hover:underline"
        >
          <Initiales
            nom={examen.patient_name}
            type={examen.type}
            className="hidden sm:inline-flex"
          />
          {examen.patient_name}
        </Link>
        <span className="mt-1 block sm:hidden">{etat}</span>
      </TableCell>
      <TableCell className="hidden sm:table-cell">
        <Badge variant={examen.type}>{LIBELLE_TYPE[examen.type]}</Badge>
      </TableCell>
      <TableCell className="hidden text-muted-foreground md:table-cell">
        {examen.site_libelle || 'Non renseigné'}
      </TableCell>
      <TableCell className="hidden sm:table-cell">{etat}</TableCell>
      <TableCell className="pr-4 text-right sm:pr-5">
        <span className="inline-flex items-center gap-1">
          <Button
            asChild
            variant={reprendre ? 'default' : 'outline'}
            className="hidden w-28 sm:inline-flex"
          >
            <Link
              href={adresse}
              aria-label={`${reprendre ? 'Reprendre' : 'Ouvrir'} l'examen de ${examen.patient_name}`}
            >
              {reprendre ? 'Reprendre' : 'Ouvrir'}
            </Link>
          </Button>
          <Can permission="exams:edit-site">
            <BoutonModifierSite
              examenId={examen.id}
              numeroExamen={examen.numero_examen}
              estAdulte={estAdulte}
              siteActuelId={examen.site}
              siteActuelLibelle={examen.site_libelle}
            />
          </Can>
          <BoutonSupprimerExamen
            examenId={examen.id}
            numeroExamen={examen.numero_examen}
            patientNom={examen.patient_name}
            estAdulte={estAdulte}
          />
        </span>
      </TableCell>
    </TableRow>
  );
}
