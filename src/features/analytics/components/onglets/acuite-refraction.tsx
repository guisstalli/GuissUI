'use client';

import { COULEUR_SERIE } from '@/components/ui/carte-graphique/series';

import { useAnalyticsRefraction } from '../../api/get-analytics-refraction';
import { useAnalyticsVisualAcuity } from '../../api/get-analytics-visual-acuity';
import { decimale, surTotal } from '../../utils/ecriture';
import { versApi } from '../../utils/filtres-page';
import { CarteAnneau } from '../carte-anneau';
import { CarteBarres } from '../carte-barres';
import { ChiffreSur } from '../chiffre-sur';
import { EtatOnglet } from '../etat-onglet';

import type { PropsOnglet } from './props';

const dioptries = (valeur: number | null | undefined) =>
  valeur == null ? '—' : `${decimale(valeur, 2)} D`;
const dixiemes = (valeur: number | null | undefined) =>
  valeur == null ? '—' : `${decimale(valeur)}/10`;

export function AcuiteRefraction({
  filtres,
  fin,
  plancher,
  lienExamens,
}: PropsOnglet) {
  const api = versApi(filtres, fin);
  const acuite = useAnalyticsVisualAcuity({ filters: api });
  const refraction = useAnalyticsRefraction({ filters: api });
  if (!acuite.data || !refraction.data) {
    return <EtatOnglet requetes={[acuite, refraction]} />;
  }

  const av = acuite.data.kpis;
  const sansCorrection = acuite.data.uncorrected_best_eye;
  const sous10 = av.count_av_less_than_10 ?? 0;
  const sous5 = av.count_av_less_than_5 ?? 0;
  const sous3 = av.count_av_less_than_3 ?? 0;
  const zeros = av.av_zero_excluded ?? 0;

  const ref = refraction.data.kpis;
  const { severity } = refraction.data;
  const myopes = ref.myope_count ?? 0;
  const hypermetropes = ref.hypermetrope_count ?? 0;
  const gravites = severity
    ? (
        [
          ['Myopie', severity.myopie, 'var(--primary)'],
          ['Hypermétropie', severity.hypermetropie, COULEUR_SERIE.surveiller],
        ] as const
      ).flatMap(([nom, { legere, moyenne, forte }, couleur]) => [
        { libelle: `${nom} légère`, valeur: legere, couleur },
        { libelle: `${nom} moyenne`, valeur: moyenne, couleur },
        { libelle: `${nom} forte`, valeur: forte, couleur },
      ])
    : [];
  const moyenneFiable = (effectif: number, texte: string) =>
    effectif < plancher ? '—' : texte;
  const enfants = filtres.public === 'enfants';

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <ChiffreSur
          n={av.sample_size - sous10}
          total={av.sample_size}
          plancher={plancher}
          libelle="Meilleur œil à 10/10"
          sousTexte="lunettes portées si saisies"
        />
        <ChiffreSur
          n={sous5}
          total={av.sample_size}
          plancher={plancher}
          libelle="Moins de 5/10"
          sousTexte="au meilleur œil"
          ton="surveiller"
        />
        <ChiffreSur
          n={myopes + hypermetropes}
          total={ref.sample_size}
          plancher={plancher}
          libelle="Yeux avec un défaut de réfraction"
          sousTexte="myopes ou hypermétropes, réfraction mesurée"
        />
      </div>

      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <CarteBarres
          className="lg:col-span-2"
          titre="Acuité du meilleur œil, lunettes portées"
          sousTitre="Une valeur par examen · lunettes portées si saisies, sinon sans correction · valeurs non valides hors effectif"
          effectif={av.sample_size}
          unite="examens"
          plancher={plancher}
          lien={lienExamens}
          colonnes={['Classe', 'Examens']}
          barres={[
            {
              libelle: '10/10',
              valeur: av.sample_size - sous10,
              couleur: COULEUR_SERIE.bon,
            },
            {
              libelle: '5 à 9/10',
              valeur: sous10 - sous5,
              couleur: COULEUR_SERIE.moyen,
            },
            {
              libelle: '3 à 4/10',
              valeur: sous5 - sous3,
              couleur: COULEUR_SERIE.surveiller,
            },
            {
              libelle: 'Moins de 3/10',
              valeur: sous3,
              couleur: COULEUR_SERIE.grave,
            },
          ]}
          pieds={[
            {
              libelle:
                'Acuité moyenne (calculée en LogMAR, affichée en dixièmes)',
              valeur: moyenneFiable(
                av.av_logmar_sample ?? av.sample_size - zeros,
                `${dixiemes(av.av_logmar_decimal)} sur ${av.av_logmar_sample ?? av.sample_size - zeros} examens`,
              ),
            },
            ...(zeros > 0
              ? [
                  {
                    libelle:
                      'Acuités nulles sans stade : hors moyenne, comptées dans « Moins de 3/10 »',
                    valeur: zeros < plancher ? `< ${plancher}` : String(zeros),
                  },
                ]
              : []),
            ...(sansCorrection
              ? [
                  {
                    libelle: 'Sans correction, meilleur œil : moyenne',
                    valeur: moyenneFiable(
                      sansCorrection.sample_size,
                      dixiemes(sansCorrection.av_logmar_decimal),
                    ),
                  },
                  {
                    libelle: 'Sans correction, moins de 3/10',
                    valeur: surTotal(
                      sansCorrection.count_av_less_than_3 ?? 0,
                      sansCorrection.sample_size,
                      plancher,
                    ),
                  },
                ]
              : []),
          ]}
        />

        <CarteAnneau
          titre="Équivalent sphérique, par œil"
          sousTitre={`Réfraction mesurée, jamais la prescription${enfants ? ' · sans cycloplégie (hypermétropie sous-estimée)' : ''}`}
          unite="yeux"
          plancher={plancher}
          lien={lienExamens}
          parts={[
            { libelle: 'Myope', valeur: myopes, couleur: 'var(--primary)' },
            {
              libelle: 'Normal',
              valeur: ref.normal_count ?? 0,
              couleur: COULEUR_SERIE.autre,
            },
            {
              libelle: 'Hypermétrope',
              valeur: hypermetropes,
              couleur: COULEUR_SERIE.surveiller,
            },
          ]}
          pieds={[
            {
              libelle: 'EQS moyen',
              valeur: `OD ${moyenneFiable(ref.sample_size_od ?? 0, dioptries(ref.eqs_mean_od))} · OG ${moyenneFiable(ref.sample_size_og ?? 0, dioptries(ref.eqs_mean_og))}`,
            },
            {
              libelle: 'EQS moyen des myopes · des hypermétropes',
              valeur: `${moyenneFiable(myopes, dioptries(ref.eqs_mean_myopes))} · ${moyenneFiable(hypermetropes, dioptries(ref.eqs_mean_hypermetropes))}`,
            },
            {
              libelle: 'Astigmatisme',
              valeur: `${surTotal(ref.astigmatism_eyes_n ?? 0, ref.astigmatism_eyes_evaluable ?? 0, plancher)} yeux`,
            },
            {
              libelle: 'Anisométropie',
              valeur: `${surTotal(ref.anisometropia_count ?? 0, ref.anisometropia_evaluable ?? 0, plancher)} examens`,
            },
          ]}
        />

        <CarteBarres
          titre="Gravité de l'amétropie, par œil"
          sousTitre={`Légère : moins de 3 D · moyenne : 3 à 6 D · forte : plus de 6 D (équivalent sphérique)${enfants ? ' · sans cycloplégie' : ''}`}
          effectif={myopes + hypermetropes}
          unite="yeux"
          plancher={plancher}
          lien={lienExamens}
          colonnes={['Gravité', 'Yeux']}
          barres={gravites}
          pieds={[
            {
              libelle: 'Myopie forte (plus de 6 D)',
              valeur: `${surTotal(severity?.myopie.forte ?? 0, myopes, plancher)} yeux myopes`,
            },
          ]}
        />
      </div>
    </div>
  );
}
