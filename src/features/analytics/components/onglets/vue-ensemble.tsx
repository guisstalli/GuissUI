'use client';

import dynamic from 'next/dynamic';

import { CarteGraphique } from '@/components/ui/carte-graphique/carte-graphique';
import { COULEUR_SERIE } from '@/components/ui/carte-graphique/series';
import { Chiffre } from '@/components/ui/chiffre/chiffre';
import { Skeleton } from '@/components/ui/skeleton';

import { useAnalyticsGlaucoma } from '../../api/get-analytics-glaucoma';
import { useAnalyticsOverview } from '../../api/get-analytics-overview';
import { useAnalyticsTimeline } from '../../api/get-analytics-timeline';
import { decimale, ecrire, estMasque, part } from '../../utils/ecriture';
import { publicDe, regrouper, versApi } from '../../utils/filtres-page';
import { CarteAnneau } from '../carte-anneau';
import { CarteBarres, raisonDuVide } from '../carte-barres';
import { ChiffreSur } from '../chiffre-sur';
import { EtatOnglet } from '../etat-onglet';
import { Pieds } from '../pieds';

import type { PropsOnglet } from './props';

// Recharts pèse lourd : il ne part qu'avec le graphique.
// eslint-disable-next-line @typescript-eslint/naming-convention
const CourbeExamens = dynamic(
  () => import('../courbe-examens').then((m) => m.CourbeExamens),
  { ssr: false, loading: () => <Skeleton className="h-56" /> },
);

export function VueEnsemble({
  filtres,
  fin,
  plancher,
  lienExamens,
  lienPatients,
  onGlaucome,
}: PropsOnglet & { onGlaucome: () => void }) {
  const api = versApi(filtres, fin);
  const choisi = publicDe(filtres);
  const avecAutres = choisi.adultes || choisi.enfants;

  const ensemble = useAnalyticsOverview({ filters: api });
  const glaucome = useAnalyticsGlaucoma({ filters: api });
  const autres = useAnalyticsTimeline({
    filters: { ...api, driver_scope: 'exclude' },
    enabled: avecAutres,
  });
  const conducteurs = useAnalyticsTimeline({
    filters: { ...api, driver_scope: 'only' },
    enabled: choisi.conducteurs,
  });

  if (
    !ensemble.data ||
    !glaucome.data ||
    (avecAutres && !autres.data) ||
    (choisi.conducteurs && !conducteurs.data)
  ) {
    return <EtatOnglet requetes={[ensemble, glaucome, autres, conducteurs]} />;
  }

  const { population } = ensemble.data;
  const { kpis } = glaucome.data;
  const parMois = filtres.periode === '3-mois';
  const parSemaines = [autres.data, conducteurs.data].some(
    (serie) => serie?.granularity === 'week',
  );

  const tranches = regrouper({
    sansConducteurs: avecAutres ? autres.data : undefined,
    conducteurs: choisi.conducteurs ? conducteurs.data : undefined,
    periode: filtres.periode,
    fin,
  });
  const publics = (
    [
      ['adultes', 'Adultes (hors conducteurs)', COULEUR_SERIE.adulte],
      ['enfants', 'Enfants', COULEUR_SERIE.enfant],
      ['conducteurs', 'Conducteurs', COULEUR_SERIE.conducteur],
    ] as const
  )
    .filter(([cle]) => choisi[cle])
    .map(([cle, libelle, couleur]) => {
      const valeurs = tranches.map((tranche) => tranche[cle]);
      return {
        cle,
        libelle,
        couleur,
        valeurs,
        total: valeurs.reduce((somme, n) => somme + n, 0),
      };
    });
  const total = publics.reduce((somme, { total: n }) => somme + n, 0);
  const enfants = publics.find(({ cle }) => cle === 'enfants')?.total ?? 0;

  const parTranche = tranches.map((t) => t.adultes + t.enfants + t.conducteurs);
  const [avant, derniere] = parTranche.slice(-2);
  const hausse =
    !parMois &&
    derniere > avant &&
    !estMasque(avant, plancher) &&
    !estMasque(derniere, plancher);

  const sexes = population.sex_distribution;
  const nSexes = Object.values(sexes).reduce((somme, n) => somme + n, 0);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Chiffre
          valeur={ecrire(
            population.patients_examined ?? population.patients_total,
            plancher,
          )}
          libelle="Patients examinés"
          sousTexte="personnes, sur la période"
        />
        <Chiffre
          valeur={ecrire(population.examens_total, plancher)}
          libelle="Examens"
          sousTexte={
            hausse
              ? `${derniere - avant} de plus que les 7 jours d'avant (${avant} → ${derniere})`
              : 'sur la période'
          }
        />
        <ChiffreSur
          n={kpis.glaucoma_suspect_count}
          total={kpis.glaucoma_evaluable_exams ?? kpis.sample_size}
          plancher={plancher}
          libelle="Glaucome suspect"
          sousTexte={
            filtres.public === 'enfants'
              ? 'C/D et écart de C/D ; tension rarement mesurée'
              : 'au moins un des trois critères'
          }
          ton={kpis.glaucoma_suspect_count ? 'anormal' : 'neutre'}
          onClick={onGlaucome}
        />
      </div>

      <div className="grid items-stretch gap-5 lg:grid-cols-3">
        <CarteGraphique
          className="lg:col-span-2"
          titre={
            parMois ? 'Examens par mois' : 'Examens par tranche de 7 jours'
          }
          sousTitre={
            parMois
              ? `Dernier mois en cours${parSemaines ? ' · semaines entières, rangées au mois de leur lundi' : ''}`
              : undefined
          }
          effectif={{ valeur: ecrire(total, plancher), unite: 'examens' }}
          lien={lienExamens}
          legende={publics.map(({ libelle, couleur }) => ({
            libelle,
            couleur,
          }))}
          tableau={{
            colonnes: ['Période', ...publics.map(({ libelle }) => libelle)],
            lignes: tranches.map(({ libelle }, i) => [
              libelle,
              ...publics.map(({ valeurs }) => ecrire(valeurs[i], plancher)),
            ]),
          }}
          vide={raisonDuVide(total, plancher)}
        >
          <CourbeExamens
            courbes={publics}
            libelles={tranches.map(({ libelle }) => libelle)}
            plancher={plancher}
          />
          <Pieds
            lignes={[
              {
                libelle: 'Total sur la période',
                valeur: `${ecrire(total, plancher)} examens`,
              },
            ]}
          />
        </CarteGraphique>

        <CarteAnneau
          titre="Répartition par sexe"
          sousTitre="Patients examinés"
          unite="patients"
          plancher={plancher}
          lien={lienPatients}
          parts={[
            {
              libelle: 'Femmes',
              valeur: sexes.F ?? 0,
              couleur: 'var(--primary)',
            },
            {
              libelle: 'Hommes',
              valeur: sexes.H ?? 0,
              couleur: COULEUR_SERIE.autre,
            },
            ...(sexes.A
              ? [
                  {
                    libelle: 'Anonymes',
                    valeur: sexes.A,
                    couleur: 'var(--border-strong)',
                  },
                ]
              : []),
          ]}
          pieds={[
            {
              libelle: 'Femmes',
              valeur: part(sexes.F ?? 0, nSexes, plancher) ?? decimale(null),
            },
          ]}
        />

        <CarteBarres
          className="lg:col-span-2"
          titre="Examens par public"
          effectif={total}
          unite="examens"
          plancher={plancher}
          lien={lienExamens}
          colonnes={['Public', 'Examens']}
          barres={publics.map(({ libelle, total: valeur, couleur }) => ({
            libelle,
            valeur,
            couleur,
          }))}
          pieds={[
            {
              libelle: 'Part des enfants',
              valeur: part(enfants, total, plancher) ?? '—',
            },
          ]}
        />
      </div>
    </div>
  );
}
