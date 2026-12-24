import { z } from 'zod';

// Sous l'effectif minimal (réglage du serveur), l'API remplace les pourcentages
// d'un bloc par `null` et y joint `min_sample` : `null` veut dire « masqué », pas 0.
const PourcentageSchema = z.number().nullable();
const MinSampleSchema = z.number().optional();

export const ANALYTICS_SCOPE_VALUES = [
  'population',
  'patient',
  'exam',
] as const;
export const EXAM_TYPE_VALUES = ['all', 'child', 'adult'] as const;
export const SEX_VALUES = ['H', 'F', 'A'] as const;
export const AGE_BAND_VALUES = ['all', 'child', 'adult', 'over_40'] as const;
export const EXAM_SCOPE_VALUES = ['all', 'first'] as const;
// Périmètre conducteur à trois choix (C18) : hors conducteurs (défaut de l'API),
// conducteurs seuls, ou toute la population.
export const DRIVER_SCOPE_VALUES = ['exclude', 'only', 'all'] as const;

// Critères cliniques de cohorte (un seul à la fois côté backend)
export const ACUITY_VALUES = ['malvoyance', 'basse_vision', 'moyenne'] as const;
export const TENSION_VALUES = [
  'hypertonie_legere',
  'hypertonie_moderee',
] as const;
export const CONCLUSION_VALUES = [
  'compatible',
  'incompatible',
  'a_risque',
] as const;
export const SYMPTOM_VALUES = [
  'BAV',
  'ROUGEUR',
  'DOULEUR',
  'DIPLOPIE',
  'STRABISME',
  'NYSTAGMUS',
  'PTOSIS',
  'PURIT_OCULAIRE',
  'LARMOIEMENT',
  'SECRETIONS',
  'AUTRES',
] as const;
export const COHORT_SEVERITY_VALUES = ['high', 'medium', 'low'] as const;

export const AnalyticsScopeSchema = z.enum(ANALYTICS_SCOPE_VALUES);
export const ExamTypeSchema = z.enum(EXAM_TYPE_VALUES);
export const SexSchema = z.enum(SEX_VALUES);
export const AgeBandSchema = z.enum(AGE_BAND_VALUES);
export const ExamScopeSchema = z.enum(EXAM_SCOPE_VALUES);
export const DriverScopeSchema = z.enum(DRIVER_SCOPE_VALUES);
export const AcuityCategorySchema = z.enum(ACUITY_VALUES);
export const TensionCategorySchema = z.enum(TENSION_VALUES);
export const ConclusionCategorySchema = z.enum(CONCLUSION_VALUES);
export const SymptomCodeSchema = z.enum(SYMPTOM_VALUES);
export const CohortSeveritySchema = z.enum(COHORT_SEVERITY_VALUES);

export const AnalyticsFiltersSchema = z.object({
  date_start: z.string().optional(),
  date_end: z.string().optional(),
  analytics_scope: AnalyticsScopeSchema.optional(),
  exam_type: ExamTypeSchema.optional(),
  patient_id: z.number().optional(),
  exam_id: z.number().optional(),
  site_id: z.array(z.number()).optional(),
  sex: SexSchema.optional(),
  age_band: AgeBandSchema.optional(),
  exam_scope: ExamScopeSchema.optional(),
  driver_only: z.boolean().optional(),
  driver_scope: DriverScopeSchema.optional(),
  // Critères cliniques de cohorte — un seul appliqué à la fois
  acuity: AcuityCategorySchema.optional(),
  tension: TensionCategorySchema.optional(),
  conclusion: ConclusionCategorySchema.optional(),
  symptom: SymptomCodeSchema.optional(),
  // Phase 2 — restreint toutes les métriques à la cohorte sélectionnée
  patient_ids: z.array(z.number()).optional(),
});

export const AnalyticsOverviewSchema = z.object({
  filters: AnalyticsFiltersSchema,
  population: z.object({
    patients_total: z.number(),
    // Patients réellement examinés (C12) ; optionnel pour les anciennes réponses.
    patients_examined: z.number().optional(),
    examens_total: z.number(),
    age_mean: z.number().nullable(),
    sex_distribution: z.record(z.number()),
    // Optionnel pour rétro-compatibilité — alimente le donut « Verdicts cliniques »
    conclusion_distribution: z.record(z.number()).optional(),
    // Conclusions en attente de validation (D41) : hors verdicts, affichées à côté du donut. Facultatif (anciennes réponses).
    en_attente_validation: z.number().optional(),
  }),
});

export const AnalyticsTimelineItemSchema = z.object({
  date: z.string(),
  child_examens: z.number(),
  adult_examens: z.number(),
  total_examens: z.number(),
});
export const AnalyticsTimelineSchema = z.object({
  filters: AnalyticsFiltersSchema,
  timeline: z.array(AnalyticsTimelineItemSchema),
});

export const AnalyticsSiteItemSchema = z.object({
  site_id: z.number().nullable(),
  site_libelle: z.string(),
  patients_total: z.number(),
  examens_total: z.number(),
  av_mean: z.number().nullable(),
  to_mean: z.number().nullable(),
  av_sample_size: z.number().optional(),
  to_sample_size: z.number().optional(),
});
export const AnalyticsSitesSchema = z.object({
  filters: AnalyticsFiltersSchema,
  sites: z.array(AnalyticsSiteItemSchema),
});

export const AnalyticsGlaucomaItemSchema = z.object({
  to: z.number(),
  cd: z.number(),
});
export const AnalyticsGlaucomaSchema = z.object({
  filters: AnalyticsFiltersSchema,
  kpis: z.object({
    cd_mean: z.number().nullable(),
    pct_cd_above_03: PourcentageSchema,
    pct_cd_above_06: PourcentageSchema,
    glaucoma_suspect_count: z.number(),
    glaucoma_high_risk_count: z.number(),
    sample_size: z.number(),
    min_sample: MinSampleSchema,
  }),
  scatter_to_cd: z.array(AnalyticsGlaucomaItemSchema),
});

const _AcuitySummarySchema = z.object({
  sample_size: z.number(),
  av_logmar_mean: z.number().nullable().optional(),
  av_logmar_decimal: z.number().nullable().optional(),
  av_zero_count: z.number().optional(),
  av_zero_excluded: z.number().optional(),
  count_av_less_than_10: z.number().optional(),
  pct_av_less_than_10: PourcentageSchema,
  count_av_less_than_5: z.number().optional(),
  pct_av_less_than_5: PourcentageSchema,
  count_av_less_than_3: z.number().optional(),
  pct_av_less_than_3: PourcentageSchema,
});

export const AnalyticsVisualAcuitySchema = z.object({
  filters: AnalyticsFiltersSchema,
  // Unité de comptage appliquée par l'API (décision 38) : un patient revu compte
  // une fois (dernier examen) ou chaque examen compte.
  unite: z.enum(['patient', 'examen']).optional(),
  kpis: z.object({
    av_mean: z.number().nullable(),
    av_logmar_mean: z.number().nullable().optional(),
    av_logmar_decimal: z.number().nullable().optional(),
    av_zero_count: z.number().optional(),
    av_zero_excluded: z.number().optional(),
    pct_av_less_than_10: PourcentageSchema,
    pct_av_less_than_5: PourcentageSchema,
    pct_av_less_than_3: PourcentageSchema,
    count_av_less_than_10: z.number().optional(),
    count_av_less_than_5: z.number().optional(),
    count_av_less_than_3: z.number().optional(),
    sample_size: z.number(),
    min_sample: MinSampleSchema,
    patients_count: z.number().optional(),
  }),
  // Second indicateur (C19) : sans correction, meilleur œil, une valeur par examen.
  uncorrected_best_eye: _AcuitySummarySchema.optional(),
});

export const AnalyticsRefractionSchema = z.object({
  filters: AnalyticsFiltersSchema,
  kpis: z.object({
    eqs_mean: z.number().nullable(),
    pct_myope: PourcentageSchema,
    pct_hypermetrope: PourcentageSchema,
    pct_normal: PourcentageSchema,
    myope_count: z.number().optional(),
    hypermetrope_count: z.number().optional(),
    normal_count: z.number().optional(),
    eqs_mean_od: z.number().nullable().optional(),
    eqs_mean_og: z.number().nullable().optional(),
    sample_size_od: z.number().optional(),
    sample_size_og: z.number().optional(),
    eqs_mean_myopes: z.number().nullable().optional(),
    eqs_mean_hypermetropes: z.number().nullable().optional(),
    anisometropia_count: z.number().optional(),
    anisometropia_evaluable: z.number().optional(),
    astigmatism_eyes_n: z.number().optional(),
    astigmatism_eyes_evaluable: z.number().optional(),
    sample_size: z.number(),
    min_sample: MinSampleSchema,
    patients_count: z.number().optional(),
  }),
  severity: z
    .object({
      myopie: z.object({
        legere: z.number(),
        moyenne: z.number(),
        forte: z.number(),
      }),
      hypermetropie: z.object({
        legere: z.number(),
        moyenne: z.number(),
        forte: z.number(),
      }),
    })
    .optional(),
});

export const AnalyticsOcularTensionSchema = z.object({
  filters: AnalyticsFiltersSchema,
  kpis: z.object({
    to_mean: z.number().nullable(),
    pct_to_above_21: PourcentageSchema,
    pct_to_above_25: PourcentageSchema,
    count_to_above_21: z.number().optional(),
    count_to_above_25: z.number().optional(),
    sample_size: z.number(),
    min_sample: MinSampleSchema,
    patients_count: z.number().optional(),
  }),
  by_eye: z
    .record(
      z.object({
        to_mean: z.number().nullable(),
        count_to_above_21: z.number(),
        pct_to_above_21: PourcentageSchema,
        sample_size: z.number(),
      }),
    )
    .optional(),
});

export const AnalyticsPachymetrySchema = z.object({
  filters: AnalyticsFiltersSchema,
  kpis: z.object({
    pachymetry_mean: z.number().nullable(),
    sample_size: z.number(),
    min_sample: MinSampleSchema,
  }),
});

export const AnalyticsSymptomsSchema = z.object({
  filters: AnalyticsFiltersSchema,
  kpis: z.object({
    symptoms: z.record(z.number()),
    top_diagnostics: z.array(z.tuple([z.string(), z.number()])),
    // Liste complète (C9) : top 10 affiché, le reste sur demande.
    all_diagnostics: z.array(z.tuple([z.string(), z.number()])).optional(),
    diagnostics_exam_count: z.number().optional(),
    /** D41 : conclusions non validées, donc exclues des verdicts ci-dessus. */
    en_attente_validation: z.number().optional(),
    esterman_mean: z.number().nullable(),
    esterman_sample_size: z.number(),
  }),
});

// =============================================================================
// NEW ANALYTICS SCHEMAS
// =============================================================================

const _NamedCountSchema = z.object({ name: z.string(), count: z.number() });

export const AnalyticsRiskFactorsSchema = z.object({
  filters: AnalyticsFiltersSchema,
  sample_size: z.number(),
  min_sample: MinSampleSchema,
  // Couverture (C16) : les % portent sur les fiches renseignées.
  coverage: z
    .object({
      patients_examined: z.number(),
      with_record: z.number(),
      not_recorded: z.number(),
      coverage_pct: PourcentageSchema,
    })
    .optional(),
  screen_usage: z.object({
    uses_screen_pct: PourcentageSchema,
    mean_hours_per_day: z.number().nullable(),
    screen_users_count: z.number(),
  }),
  family_history: z.object({
    has_familial_pct: PourcentageSchema,
    cecite_pct: PourcentageSchema,
    gpao_pct: PourcentageSchema,
    other_pct: PourcentageSchema,
    other_categories: z
      .array(z.object({ name: z.string(), count: z.number(), pct: z.number() }))
      .optional(),
  }),
  medical_antecedents: z.object({
    has_medical_pct: PourcentageSchema,
    has_ophthalmic_pct: PourcentageSchema,
    top_ophthalmic: z.array(_NamedCountSchema),
    top_medical: z.array(_NamedCountSchema).optional(),
  }),
  addiction: z.object({
    has_addiction_pct: PourcentageSchema,
    type_distribution: z.object({
      TABAGISME_pct: PourcentageSchema,
      ALCOOL_pct: PourcentageSchema,
      AUTRES_pct: PourcentageSchema,
    }),
  }),
});

export const AnalyticsSymptomsFullSchema = z.object({
  filters: AnalyticsFiltersSchema,
  sample_size: z.number(),
  min_sample: MinSampleSchema,
  no_symptom_pct: PourcentageSchema,
  symptom_distribution: z.array(
    z.object({ symptom: z.string(), count: z.number(), pct: z.number() }),
  ),
  diplopie_detail: z.object({
    sample_size: z.number(),
    min_sample: MinSampleSchema,
    monoculaire_pct: PourcentageSchema,
    binoculaire_pct: PourcentageSchema,
  }),
  strabisme_detail: z.object({
    sample_size: z.number(),
    min_sample: MinSampleSchema,
    convergent_pct: PourcentageSchema,
    divergent_pct: PourcentageSchema,
    od_pct: PourcentageSchema,
    og_pct: PourcentageSchema,
    odg_pct: PourcentageSchema,
  }),
});

const _SegmentStatsSchema = <T extends z.ZodRawShape>(extraFields: T) =>
  z.object({
    sample_size: z.number(),
    min_sample: MinSampleSchema,
    distribution: z.record(z.number()),
    ...extraFields,
  });

export const LesionStructureSchema = z.object({
  examined_eyes: z.number(),
  examined_patients: z.number(),
  items: z.array(
    z.object({
      value: z.string(),
      eyes: z.number(),
      eyes_pct: PourcentageSchema,
      patients: z.number(),
      patients_pct: PourcentageSchema,
    }),
  ),
});

export const AnalyticsBiomicroscopySchema = z.object({
  filters: AnalyticsFiltersSchema,
  // Lésions seules, en % d'yeux et de patients examinés (C15).
  lesions: z.record(LesionStructureSchema).optional(),
  anterior: z.object({
    segment_distribution: z.record(z.number()),
    cristallin: _SegmentStatsSchema({
      normal_pct: PourcentageSchema,
      opaque_pct: PourcentageSchema,
      pseudophakie_pct: PourcentageSchema,
      colobome_pct: PourcentageSchema,
      aphakie_pct: PourcentageSchema,
    }),
    cornee: _SegmentStatsSchema({
      normal_pct: PourcentageSchema,
      opacite_axe_pct: PourcentageSchema,
      opacite_peripherie_pct: PourcentageSchema,
      opacite_totale_pct: PourcentageSchema,
    }),
  }),
  posterior: z.object({
    segment_distribution: z.record(z.number()),
    papille: _SegmentStatsSchema({
      normale_pct: PourcentageSchema,
      excavation_elargie_pct: PourcentageSchema,
      atrophie_pct: PourcentageSchema,
      oedeme_pct: PourcentageSchema,
    }),
    macula: _SegmentStatsSchema({
      normal_pct: PourcentageSchema,
      dmla_pct: PourcentageSchema,
      oedeme_pct: PourcentageSchema,
      cicatrice_pct: PourcentageSchema,
    }),
    vaisseaux_retiniens: _SegmentStatsSchema({
      normaux_pct: PourcentageSchema,
      arteriosclerose_pct: PourcentageSchema,
      ovr_pct: PourcentageSchema,
      oar_pct: PourcentageSchema,
    }),
    retine_peripherique: _SegmentStatsSchema({
      normal_pct: PourcentageSchema,
      dehiscence_pct: PourcentageSchema,
      hemorragie_pct: PourcentageSchema,
    }),
  }),
});

const _CoverTestSchema = z.object({
  sample_size: z.number(),
  min_sample: MinSampleSchema,
  orthotropie_pct: PourcentageSchema,
  tropie_pct: PourcentageSchema,
  phorie_pct: PourcentageSchema,
});

export const AnalyticsPediatricSchema = z.object({
  filters: AnalyticsFiltersSchema,
  sample_size: z.number(),
  min_sample: MinSampleSchema,
  alignment: z.object({
    orthotropie_pct: PourcentageSchema,
    esotropie_pct: PourcentageSchema,
    exotropie_pct: PourcentageSchema,
    distribution: z.record(z.number()),
  }),
  stereopsis_lang_ii: z.object({
    tested_pct: PourcentageSchema,
    success_count: z.number(),
    success_pct: PourcentageSchema,
  }),
  cover_test_vl: _CoverTestSchema,
  cover_test_vp: _CoverTestSchema,
});

export const AnalyticsVisualFieldSchema = z.object({
  filters: AnalyticsFiltersSchema,
  sample_size: z.number(),
  esterman_mean: z.number().nullable(),
  // Conducteurs seulement (C10) ; déficit = plus de 13 % de champ déficitaire.
  drivers_count: z.number().optional(),
  drivers_deficit_count: z.number().optional(),
  defect_distribution: z.array(
    z.object({ value: z.string(), count: z.number(), pct: z.number() }),
  ),
  mean_field_extents: z.object({
    superieure_mean: z.number().nullable(),
    inferieure_mean: z.number().nullable(),
    horizontal_mean: z.number().nullable(),
  }),
});

export const AnalyticsDriverExperienceSchema = z.object({
  filters: AnalyticsFiltersSchema,
  sample_size: z.number(),
  etat_conducteur: z.record(z.object({ count: z.number(), pct: z.number() })),
  accidents: z.object({
    mean_accidents_per_driver: z.number().nullable(),
    drivers_with_accident_pct: PourcentageSchema,
    corporel_dommage_pct: PourcentageSchema,
    materiel_dommage_pct: PourcentageSchema,
    accident_per_visit: z.array(
      z.object({ visit: z.number(), mean_accidents: z.number().nullable() }),
    ),
  }),
  av_vs_accidents: z.array(
    z.object({
      av_range: z.string(),
      mean_accidents: z.number().nullable(),
      count: z.number(),
    }),
  ),
});

// =============================================================================
// COHORT SCHEMAS (Explorateur de cohortes cliniques)
// =============================================================================

export const CohortPatientItemSchema = z.object({
  id: z.number(),
  full_name: z.string(),
  sex: z.string(),
  age: z.number(),
  is_driver: z.boolean(),
  last_exam_date: z.string().nullable(),
});

export const CohortSummarySchema = z.object({
  count: z.number(),
  criterion_label: z.string(),
  severity: CohortSeveritySchema,
});

export const CohortResponseSchema = z.object({
  limit: z.number(),
  offset: z.number(),
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(CohortPatientItemSchema),
  summary: CohortSummarySchema,
});
