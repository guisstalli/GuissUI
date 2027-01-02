'use client';

import { ClipboardList, Search } from 'lucide-react';
import { useState } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button/button';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Input, classeChamp } from '@/components/ui/input';
import { LigneLien, ListeLignes } from '@/components/ui/ligne-lien/ligne-lien';
import { PhraseLecture } from '@/components/ui/phrase-lecture/phrase-lecture';
import { Segments } from '@/components/ui/segments/segments';
import { Skeleton } from '@/components/ui/skeleton';
import { useActiveSites } from '@/features/sites/api/get-active-sites';
import {
  CAPABILITY,
  hasCapability,
  useMyCapabilities,
} from '@/lib/capabilities';
import { cn } from '@/lib/utils';
import { aujourdhui, dateLongue, enMajuscule } from '@/utils/dates-fr';

import {
  type EtatExamen,
  type ExamenDuJour,
  useExamensDuJour,
} from './examens-du-jour';
import { NouveauPatient } from './nouveau-patient';
import { useSiteDuJour } from './site-du-jour';

const TITRE = 'Ma journée';

type Filtre = 'tous' | EtatExamen;

const TITRES_LISTE: Record<Filtre, string> = {
  tous: 'Examens du jour',
  cours: 'Examens en cours',
  termine: 'Examens terminés',
  inconnu: "Examens d'enfant",
};

const TYPES = {
  adulte: 'Adulte',
  enfant: 'Enfant',
  conducteur: 'Conducteur',
} as const;

const sansAccent = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const heure = (iso: string) =>
  new Date(iso).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

function LigneExamen({
  examen,
  avecSite,
  saisit,
}: {
  examen: ExamenDuJour;
  avecSite: boolean;
  saisit: boolean;
}) {
  const enCours = examen.etat === 'cours';
  // Qui ne saisit pas de mesures ne « reprend » pas un examen, il l'ouvre.
  const action = enCours && saisit ? 'Reprendre' : 'Ouvrir';

  return (
    <LigneLien
      href={examen.href}
      chevron
      className="grid-cols-[52px_minmax(0,1fr)_auto] sm:grid-cols-[52px_minmax(0,1fr)_110px_104px]"
    >
      <span className="text-[13px] font-semibold tabular-nums text-muted-foreground">
        {heure(examen.cree)}
      </span>
      <span className="min-w-0">
        <span className="font-semibold">{examen.nom}</span>{' '}
        <Badge variant={examen.type}>{TYPES[examen.type]}</Badge>
        {avecSite && examen.site && (
          <span className="block text-[13px] text-muted-foreground">
            {examen.site}
          </span>
        )}
      </span>
      <span className="col-start-2 sm:col-start-auto">
        {examen.etat !== 'inconnu' && (
          <Badge variant={enCours ? 'alerte' : 'succes'}>
            {enCours ? 'En cours' : 'Terminé'}
          </Badge>
        )}
      </span>
      <span
        className={cn(
          buttonVariants({
            size: 'sm',
            variant: action === 'Reprendre' ? 'default' : 'outline',
          }),
          'col-start-3 row-start-1 sm:col-start-auto',
        )}
      >
        {action}
      </span>
    </LigneLien>
  );
}

function ContenuMaJournee() {
  const { data: capacites } = useMyCapabilities();
  const saisit =
    hasCapability(capacites, CAPABILITY.EXAMS_TECHNICAL_WRITE) ||
    hasCapability(capacites, CAPABILITY.EXAMS_CLINICAL_WRITE);

  const sites = useActiveSites();
  const [siteGarde, choisirSite] = useSiteDuJour();
  // Un site désactivé depuis laisserait une journée vide sans explication.
  const site = sites.data?.some(({ id }) => id === siteGarde)
    ? siteGarde
    : sites.data
      ? undefined
      : siteGarde;
  const nomDuSite =
    sites.data?.find(({ id }) => id === site)?.libelle ?? 'Tous les sites';

  const [filtre, setFiltre] = useState<Filtre>('tous');
  const [recherche, setRecherche] = useState('');
  const { data, isPending, isError, isFetching, refetch } =
    useExamensDuJour(site);

  const examens = data ?? [];
  const compter = (etat: EtatExamen) =>
    data && examens.filter((examen) => examen.etat === etat).length;
  const enCours = compter('cours');
  const cherche = sansAccent(recherche.trim());
  const retenus = examens.filter(
    ({ etat, nom }) =>
      (filtre === 'tous' || etat === filtre) &&
      sansAccent(nom).includes(cherche),
  );

  const changerDeSite = (suivant: number | undefined) => {
    choisirSite(suivant);
    setRecherche('');
    setFiltre('tous');
  };

  return (
    <Shell
      title={TITRE}
      soleil
      headerActions={
        <div className="flex items-center gap-2">
          <label
            htmlFor="site-du-jour"
            className="hidden text-[13px] text-muted-foreground sm:block"
          >
            Site du jour
          </label>
          <select
            id="site-du-jour"
            aria-label="Site du jour"
            value={site ?? ''}
            onChange={(e) =>
              changerDeSite(e.target.value ? Number(e.target.value) : undefined)
            }
            className={cn(classeChamp, 'h-8 w-32 sm:w-44')}
          >
            <option value="">Tous les sites</option>
            {sites.data?.map(({ id, libelle }) => (
              <option key={id} value={id}>
                {libelle}
              </option>
            ))}
          </select>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
            <div>
              <h2 className="text-2xl font-semibold leading-8">
                {enMajuscule(dateLongue(aujourdhui(), { annee: true }))}
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Site du jour : {nomDuSite}
              </p>
            </div>
            {isPending ? (
              <Skeleton className="h-24 w-64 rounded-xl" />
            ) : (
              <Chiffre
                valeur={enCours}
                libelle={
                  data
                    ? `${(enCours ?? 0) > 1 ? 'examens' : 'examen'} à reprendre · ${data.length} aujourd'hui`
                    : 'examens à reprendre'
                }
                ton={enCours ? 'surveiller' : 'neutre'}
                actif={filtre === 'cours'}
                onClick={() =>
                  setFiltre((f) => (f === 'cours' ? 'tous' : 'cours'))
                }
              />
            )}
          </div>
          <NouveauPatient />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-strong pb-3">
          <div className="max-w-full overflow-x-auto">
            <Segments
              libelle="Filtrer les examens du jour"
              valeur={filtre}
              onChange={setFiltre}
              options={[
                { valeur: 'tous', libelle: 'Tous', compte: data?.length },
                { valeur: 'cours', libelle: 'En cours', compte: enCours },
                {
                  valeur: 'termine',
                  libelle: 'Terminé',
                  compte: compter('termine'),
                },
                {
                  valeur: 'inconnu',
                  libelle: 'Enfants',
                  compte: compter('inconnu'),
                },
              ]}
            />
          </div>
          <div className="relative w-full sm:w-[300px]">
            <Search
              className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Nom du patient"
              placeholder="Nom du patient"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <section aria-labelledby="examens-du-jour">
          <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
            <h2 id="examens-du-jour" className="text-lg font-semibold">
              {TITRES_LISTE[filtre]}
            </h2>
            <p className="text-[13px] text-muted-foreground">
              {nomDuSite} · du plus récent au plus ancien
            </p>
          </div>
          <p role="status" className="sr-only">
            {data &&
              `${retenus.length} ${retenus.length > 1 ? 'examens affichés' : 'examen affiché'}`}
          </p>

          {isError && (
            <Bandeau
              ton="anormal"
              className="mb-2"
              action={
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isFetching}
                  onClick={() => refetch()}
                >
                  Réessayer
                </Button>
              }
            >
              {data
                ? "La liste n'a pas pu être mise à jour : elle peut être ancienne."
                : "Impossible de charger les examens du jour. Ce n'est pas une journée vide."}
            </Bandeau>
          )}
          {isPending ? (
            <Skeleton className="h-64" />
          ) : retenus.length > 0 ? (
            <>
              <ListeLignes aria-labelledby="examens-du-jour">
                {retenus.map((examen) => (
                  <li key={examen.cle}>
                    <LigneExamen
                      examen={examen}
                      avecSite={site === undefined}
                      saisit={saisit}
                    />
                  </li>
                ))}
              </ListeLignes>
              {retenus.some(({ etat }) => etat === 'inconnu') && (
                <PhraseLecture className="mt-3">
                  L&apos;état d&apos;un examen d&apos;enfant ne se lit pas dans
                  cette liste : ouvrez l&apos;examen pour le voir.
                </PhraseLecture>
              )}
            </>
          ) : (
            data && (
              <EtatVide icone={ClipboardList}>
                {cherche
                  ? `Aucun examen du jour ne correspond à « ${recherche.trim()} ».`
                  : "Aucun examen ici aujourd'hui."}
              </EtatVide>
            )
          )}
        </section>
      </div>
    </Shell>
  );
}

/** Accueil du technicien et de l'agent de saisie. */
export default function MaJourneePage() {
  return (
    <PageGardee
      titre={TITRE}
      droit={CAPABILITY.EXAMS_READ}
      permission="exams:view"
    >
      <ContenuMaJournee />
    </PageGardee>
  );
}
