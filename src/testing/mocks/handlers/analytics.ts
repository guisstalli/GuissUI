import { http, HttpResponse, type JsonBodyType } from 'msw';

import { env } from '@/config/env';
import type {
  AnalyticsBiomicroscopy,
  AnalyticsGlaucoma,
  AnalyticsOcularTension,
  AnalyticsOverview,
  AnalyticsPachymetry,
  AnalyticsPediatric,
  AnalyticsRefraction,
  AnalyticsRiskFactors,
  AnalyticsSites,
  AnalyticsSymptoms,
  AnalyticsTimeline,
  AnalyticsVisualAcuity,
  AnalyticsVisualField,
} from '@/features/analytics/types/types';

// Chiffres inventés, cohérents entre eux, à la forme des réponses de l'API.
const filters = {
  analytics_scope: 'population',
  exam_type: 'all',
  age_band: 'all',
  exam_scope: 'all',
} as const;

export const mockAnalyticsOverview: AnalyticsOverview = {
  filters,
  population: {
    patients_total: 245,
    patients_examined: 245,
    examens_total: 312,
    age_mean: 38.5,
    sex_distribution: { H: 145, F: 100 },
    en_attente_validation: 0,
  },
};

export const mockAnalyticsTimeline: AnalyticsTimeline = {
  filters,
  granularity: 'day',
  timeline: [],
};

export const mockAnalyticsSites: AnalyticsSites = {
  filters,
  sites: [
    {
      site_id: 1,
      site_libelle: 'Site Alpha',
      patients_total: 120,
      examens_total: 160,
      av_mean: 8.5,
      to_mean: 14.2,
      av_sample_size: 150,
    },
    {
      site_id: 2,
      site_libelle: 'Site Bêta',
      patients_total: 80,
      examens_total: 100,
      av_mean: 7.8,
      to_mean: 13.9,
      av_sample_size: 90,
    },
    {
      site_id: null,
      site_libelle: 'Unknown',
      patients_total: 4,
      examens_total: 4,
      av_mean: null,
      to_mean: null,
      av_sample_size: 0,
    },
  ],
};

export const mockAnalyticsVisualAcuity: AnalyticsVisualAcuity = {
  filters,
  unite: 'examen',
  kpis: {
    av_mean: 7.5,
    av_logmar_mean: 0.12,
    av_logmar_decimal: 7.6,
    av_logmar_sample: 285,
    av_zero_count: 15,
    av_zero_excluded: 15,
    pct_av_less_than_10: 60,
    pct_av_less_than_5: 20,
    pct_av_less_than_3: 7,
    count_av_less_than_10: 180,
    count_av_less_than_5: 60,
    count_av_less_than_3: 21,
    sample_size: 300,
  },
  uncorrected_best_eye: {
    sample_size: 290,
    av_logmar_decimal: 6.4,
    pct_av_less_than_10: 65,
    pct_av_less_than_5: 25,
    pct_av_less_than_3: 10,
    count_av_less_than_3: 29,
  },
};

export const mockAnalyticsRefraction: AnalyticsRefraction = {
  filters,
  kpis: {
    eqs_mean: -0.5,
    eqs_mean_od: -0.52,
    eqs_mean_og: -0.48,
    sample_size_od: 250,
    sample_size_og: 250,
    eqs_mean_myopes: -1.75,
    eqs_mean_hypermetropes: 1.25,
    pct_myope: 30,
    pct_hypermetrope: 10,
    pct_normal: 60,
    myope_count: 150,
    hypermetrope_count: 50,
    normal_count: 300,
    anisometropia_count: 18,
    anisometropia_evaluable: 240,
    astigmatism_eyes_n: 75,
    astigmatism_eyes_evaluable: 500,
    sample_size: 500,
  },
  severity: {
    myopie: { legere: 120, moyenne: 25, forte: 5 },
    hypermetropie: { legere: 40, moyenne: 10, forte: 0 },
  },
};

export const mockAnalyticsOcularTension: AnalyticsOcularTension = {
  filters,
  kpis: {
    to_mean: 15.1,
    pct_to_above_21: 6,
    pct_to_above_25: 2,
    count_to_above_21: 36,
    count_to_above_25: 12,
    sample_size: 600,
  },
  by_eye: {
    od: {
      to_mean: 15,
      count_to_above_21: 20,
      pct_to_above_21: 7,
      sample_size: 300,
    },
    og: {
      to_mean: 15.2,
      count_to_above_21: 16,
      pct_to_above_21: 5,
      sample_size: 300,
    },
  },
};

export const mockAnalyticsPachymetry: AnalyticsPachymetry = {
  filters,
  kpis: { pachymetry_mean: 541.4, thin_cornea_count: 11, sample_size: 210 },
};

const paires = (n: number, to: number, cd: number) =>
  Array.from({ length: n }, () => ({ to, cd }));

export const mockAnalyticsGlaucoma: AnalyticsGlaucoma = {
  filters,
  kpis: {
    cd_mean: 0.28,
    pct_cd_above_03: 8,
    pct_cd_above_06: 2,
    cd_threshold: 0.4,
    count_cd_above_threshold: 45,
    glaucoma_evaluable_exams: 293,
    glaucoma_suspect_count: 55,
    glaucoma_high_risk_count: 27,
    sample_size: 586,
  },
  // Deux bornes : 0,4 compte au-dessus du seuil, 21 mmHg non.
  scatter_to_cd: [
    ...paires(30, 21, 0.4),
    ...paires(12, 22, 0.5),
    ...paires(200, 14, 0.3),
    ...paires(25, 24, 0.2),
  ],
};

export const mockAnalyticsPediatric: AnalyticsPediatric = {
  filters,
  sample_size: 61,
  alignment: {
    orthotropie_pct: 80,
    esotropie_pct: 11,
    exotropie_pct: 8,
    distribution: { orthotropie: 49, esotropie: 7, exotropie: 5 },
  },
  stereopsis_lang_ii: {
    tested_pct: 60,
    tested_count: 58,
    success_count: 46,
    success_pct: 79,
  },
  cover_test_vl: {
    sample_size: 52,
    orthotropie_pct: 76.92,
    tropie_pct: 15.38,
    phorie_pct: 7.69,
  },
  cover_test_vp: {
    sample_size: 6,
    min_sample: 10,
    orthotropie_pct: null,
    tropie_pct: null,
    phorie_pct: null,
  },
};

export const mockAnalyticsSymptoms: AnalyticsSymptoms = {
  filters,
  kpis: {
    symptoms: { diplopie: 14, strabisme: 11, nystagmus: 4, ptosis: 0 },
    top_diagnostics: [['MYOPIE', 71]],
    all_diagnostics: [
      ['MYOPIE', 71],
      ['CATARACTE', 39],
      ['GLAUCOME', 3],
    ],
    diagnostics_exam_count: 214,
    en_attente_validation: 22,
    esterman_mean: null,
    esterman_sample_size: 0,
  },
};

const segment = { sample_size: 0, distribution: {} };
export const mockAnalyticsBiomicroscopy: AnalyticsBiomicroscopy = {
  filters,
  lesions: {
    cristallin: {
      examined_eyes: 490,
      examined_patients: 248,
      items: [
        {
          value: 'OPAQUE',
          eyes: 60,
          eyes_pct: 12,
          patients: 38,
          patients_pct: 15,
        },
        {
          value: 'APHAKIE',
          eyes: 6,
          eyes_pct: 1,
          patients: 4,
          patients_pct: 2,
        },
      ],
    },
  },
  anterior: {
    segment_distribution: {},
    cristallin: {
      ...segment,
      normal_pct: 0,
      opaque_pct: 0,
      pseudophakie_pct: 0,
      colobome_pct: 0,
      aphakie_pct: 0,
    },
    cornee: {
      ...segment,
      normal_pct: 0,
      opacite_axe_pct: 0,
      opacite_peripherie_pct: 0,
      opacite_totale_pct: 0,
    },
  },
  posterior: {
    segment_distribution: {},
    papille: {
      ...segment,
      normale_pct: 0,
      excavation_elargie_pct: 0,
      atrophie_pct: 0,
      oedeme_pct: 0,
    },
    macula: {
      ...segment,
      normal_pct: 0,
      dmla_pct: 0,
      oedeme_pct: 0,
      cicatrice_pct: 0,
    },
    vaisseaux_retiniens: {
      ...segment,
      normaux_pct: 0,
      arteriosclerose_pct: 0,
      ovr_pct: 0,
      oar_pct: 0,
    },
    retine_peripherique: {
      ...segment,
      normal_pct: 0,
      dehiscence_pct: 0,
      hemorragie_pct: 0,
    },
  },
};

export const mockAnalyticsRiskFactors: AnalyticsRiskFactors = {
  filters,
  sample_size: 98,
  coverage: {
    patients_examined: 245,
    with_record: 98,
    not_recorded: 147,
    coverage_pct: 40,
  },
  screen_usage: {
    uses_screen_pct: 0,
    mean_hours_per_day: null,
    screen_users_count: 0,
  },
  family_history: {
    has_familial_pct: 27.55,
    cecite_pct: 0,
    gpao_pct: 0,
    other_pct: 0,
    other_categories: [{ name: 'amétropie', count: 12, pct: 12 }],
  },
  medical_antecedents: {
    has_medical_pct: 44.9,
    has_ophthalmic_pct: 31.63,
    top_ophthalmic: [],
  },
  addiction: {
    has_addiction_pct: 12.24,
    type_distribution: {
      TABAGISME_pct: 0,
      ALCOOL_pct: 0,
      AUTRES_pct: 0,
    },
  },
};

export const mockAnalyticsVisualField: AnalyticsVisualField = {
  filters,
  sample_size: 41,
  esterman_mean: 7.25,
  drivers_count: 41,
  drivers_deficit_count: 12,
  defect_distribution: [],
  mean_field_extents: {
    superieure_mean: null,
    inferieure_mean: null,
    horizontal_mean: null,
  },
};

const repondre = (theme: string, corps: JsonBodyType) =>
  http.get(`${env.API_URL}/analytics/${theme}/`, () =>
    HttpResponse.json(corps),
  );

export const analyticsHandlers = [
  repondre('overview', mockAnalyticsOverview),
  repondre('timeline', mockAnalyticsTimeline),
  repondre('sites', mockAnalyticsSites),
  repondre('visual-acuity', mockAnalyticsVisualAcuity),
  repondre('refraction', mockAnalyticsRefraction),
  repondre('ocular-tension', mockAnalyticsOcularTension),
  repondre('pachymetry', mockAnalyticsPachymetry),
  repondre('glaucoma', mockAnalyticsGlaucoma),
  repondre('pediatric', mockAnalyticsPediatric),
  repondre('symptoms-diagnostics', mockAnalyticsSymptoms),
  repondre('biomicroscopy', mockAnalyticsBiomicroscopy),
  repondre('risk-factors', mockAnalyticsRiskFactors),
  repondre('visual-field', mockAnalyticsVisualField),
  repondre('classes-age', { classes: ['0-1', '2-5', '60+'] }),
];
