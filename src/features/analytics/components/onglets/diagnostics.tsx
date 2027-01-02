'use client';

import { useAnalyticsBiomicroscopy } from '../../api/get-analytics-biomicroscopy';
import { useAnalyticsOverview } from '../../api/get-analytics-overview';
import { useAnalyticsRiskFactors } from '../../api/get-analytics-risk-factors';
import { useAnalyticsSymptoms } from '../../api/get-analytics-symptoms';
import { ecrire, effectifDepuisPart, surTotal } from '../../utils/ecriture';
import { versApi } from '../../utils/filtres-page';
import { LESIONS, STRUCTURES } from '../../utils/lesions';
import type { Barre } from '../barres';
import { CarteBarres } from '../carte-barres';
import { ChiffreSur } from '../chiffre-sur';
import { EtatOnglet } from '../etat-onglet';

import type { PropsOnglet } from './props';

const SYMPTOMES = [
  ['diplopie', 'Diplopie'],
  ['strabisme', 'Strabisme'],
  ['nystagmus', 'Nystagmus'],
  ['ptosis', 'Ptosis'],
] as const;
const DIAGNOSTICS_VISIBLES = 10;

export function Diagnostics({
  filtres,
  fin,
  plancher,
  lienExamens,
  lienPatients,
}: PropsOnglet) {
  const api = versApi(filtres, fin);
  const ensemble = useAnalyticsOverview({ filters: api });
  const symptomes = useAnalyticsSymptoms({ filters: api });
  const biomicroscopie = useAnalyticsBiomicroscopy({ filters: api });
  const antecedents = useAnalyticsRiskFactors({ filters: api });
  if (
    !ensemble.data ||
    !symptomes.data ||
    !biomicroscopie.data ||
    !antecedents.data
  ) {
    return (
      <EtatOnglet
        requetes={[ensemble, symptomes, biomicroscopie, antecedents]}
      />
    );
  }

  const examens = ensemble.data.population.examens_total;
  const { kpis } = symptomes.data;
  const avecDiagnostic = kpis.diagnostics_exam_count ?? 0;
  const diagnostics = kpis.all_diagnostics ?? kpis.top_diagnostics;
  const enAttente = kpis.en_attente_validation ?? 0;

  const lesions = STRUCTURES.flatMap(([cle, libelle]) => {
    const structure = biomicroscopie.data.lesions?.[cle];
    return structure ? [{ libelle, ...structure }] : [];
  });
  const yeuxExamines = Math.max(0, ...lesions.map(({ examined_eyes: n }) => n));

  const fiches = antecedents.data.sample_size;
  const couverture = antecedents.data.coverage;
  const antecedent = (libelle: string, pourcentage: number | null): Barre => {
    const valeur = effectifDepuisPart(pourcentage, fiches);
    return {
      libelle,
      valeur,
      texte: valeur === null ? undefined : surTotal(valeur, fiches, plancher),
    };
  };
  const barresAntecedents = [
    antecedent(
      'Ophtalmologique',
      antecedents.data.medical_antecedents.has_ophthalmic_pct,
    ),
    antecedent('Médical', antecedents.data.medical_antecedents.has_medical_pct),
    antecedent('Familial', antecedents.data.family_history.has_familial_pct),
    antecedent(
      'Addiction (tabac, alcool)',
      antecedents.data.addiction.has_addiction_pct,
    ),
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <ChiffreSur
          n={avecDiagnostic}
          total={examens}
          plancher={plancher}
          libelle="Examens avec un diagnostic"
          sousTexte={
            enAttente > 0
              ? `conclusions validées seulement · ${ecrire(enAttente, plancher)} à valider, hors compte`
              : 'conclusions validées seulement'
          }
        />
        <ChiffreSur
          n={couverture?.with_record ?? fiches}
          total={couverture?.patients_examined ?? fiches}
          plancher={plancher}
          libelle="Fiches d'antécédents renseignées"
          sousTexte="patients examinés · le reste est « non renseigné »"
        />
      </div>

      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <CarteBarres
          titre="Diagnostics les plus fréquents"
          sousTitre="Examens avec au moins un diagnostic · un examen peut en avoir plusieurs"
          effectif={avecDiagnostic}
          unite="examens"
          plancher={plancher}
          lien={lienExamens}
          barres={diagnostics
            .slice(0, DIAGNOSTICS_VISIBLES)
            .map(([libelle, valeur]) => ({ libelle, valeur }))}
          tableau={{
            colonnes: ['Diagnostic', 'Examens'],
            lignes: diagnostics.map(([libelle, n]) => [
              libelle,
              ecrire(n, plancher),
            ]),
          }}
          pieds={[
            {
              libelle: 'Liste complète : « Voir en tableau »',
              valeur: `${diagnostics.length} diagnostics`,
            },
          ]}
        />
        <CarteBarres
          titre="Symptômes"
          sousTitre="Un examen peut en avoir plusieurs"
          effectif={examens}
          unite="examens"
          plancher={plancher}
          lien={lienExamens}
          colonnes={['Symptôme', 'Examens']}
          barres={SYMPTOMES.map(([cle, libelle]) => ({
            libelle,
            valeur: kpis.symptoms[cle] ?? 0,
          }))}
        />
        <CarteBarres
          titre="Lésions en biomicroscopie"
          sousTitre="Yeux avec une lésion · un segment noté normal ne compte pas de lésion"
          effectif={yeuxExamines}
          unite="yeux"
          plancher={plancher}
          lien={lienExamens}
          barres={lesions.map(({ libelle, items, examined_eyes: yeux }) => {
            const n = items.reduce((somme, { eyes }) => somme + eyes, 0);
            return {
              libelle,
              valeur: n,
              texte: surTotal(n, yeux, plancher),
            };
          })}
          tableau={{
            colonnes: ['Lésion', 'Patients', 'Yeux'],
            lignes: lesions.flatMap((structure) =>
              structure.items.map((lesion) => [
                `${structure.libelle} : ${LESIONS[lesion.value] ?? lesion.value}`,
                surTotal(
                  lesion.patients,
                  structure.examined_patients,
                  plancher,
                ),
                surTotal(lesion.eyes, structure.examined_eyes, plancher),
              ]),
            ),
          }}
        />
        <CarteBarres
          titre="Antécédents"
          sousTitre="Sur les fiches renseignées · « aucun » compte comme non"
          effectif={fiches}
          unite="fiches"
          plancher={plancher}
          lien={lienPatients}
          barres={barresAntecedents}
          tableau={{
            colonnes: ['Antécédent', 'Fiches'],
            lignes: [
              ...barresAntecedents.map(({ libelle, texte }) => [
                libelle,
                texte ?? `< ${plancher}`,
              ]),
              ...(antecedents.data.family_history.other_categories ?? []).map(
                ({ name, count }) => [
                  `Autre antécédent familial : ${name}`,
                  ecrire(count, plancher),
                ],
              ),
            ],
          }}
          pieds={
            couverture && [
              {
                libelle: 'Non renseigné',
                valeur: `${ecrire(couverture.not_recorded, plancher)} patients`,
              },
            ]
          }
        />
      </div>
    </div>
  );
}
