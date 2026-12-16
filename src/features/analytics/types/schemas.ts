import { z } from 'zod';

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
    pct_cd_above_03: z.number(),
    pct_cd_above_06: z.number(),
    glaucoma_suspect_count: z.number(),
    glaucoma_high_risk_count: z.number(),
    sample_size: z.number(),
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
  pct_av_less_than_10: z.number(),
  count_av_less_than_5: z.number().optional(),
  pct_av_less_than_5: z.number(),
  count_av_less_than_3: z.number().optional(),
  pct_av_less_than_3: z.number(),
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
    pct_av_less_than_10: z.number(),
    pct_av_less_than_5: z.number(),
    pct_av_less_than_3: z.number(),
    count_av_less_than_10: z.number().optional(),
    count_av_less_than_5: z.number().optional(),
    count_av_less_than_3: z.number().optional(),
    sample_size: z.number(),
    patients_count: z.number().optional(),
  }),
  // Second indicateur (C19) : sans correction, meilleur œil, une valeur par examen.
  uncorrected_best_eye: _AcuitySummarySchema.optional(),
});

export const AnalyticsRefractionSchema = z.object({
  filters: AnalyticsFiltersSchema,
  kpis: z.object({
    eqs_mean: z.number().nullable(),
    pct_myope: z.number(),
    pct_hypermetrope: z.number(),
    pct_normal: z.number(),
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
    pct_to_above_21: z.number(),
    pct_to_above_25: z.number(),
    count_to_above_21: z.number().optional(),
    count_to_above_25: z.number().optional(),
    sample_size: z.number(),
    patients_count: z.number().optional(),
  }),
  by_eye: z
    .record(
      z.object({
        to_mean: z.number().nullable(),
        count_to_above_21: z.number(),
        pct_to_above_21: z.number(),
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
  // Couverture (C16) : les % portent sur les fiches renseignées.
  coverage: z
    .object({
      patients_examined: z.number(),
      with_record: z.number(),
      not_recorded: z.number(),
      coverage_pct: z.number(),
    })
    .optional(),
  screen_usage: z.object({
    uses_screen_pct: z.number(),
    mean_hours_per_day: z.number().nullable(),
    screen_users_count: z.number(),
  }),
  family_history: z.object({
    has_familial_pct: z.number(),
    cecite_pct: z.number(),
    gpao_pct: z.number(),
    other_pct: z.number(),
    other_categories: z
      .array(z.object({ name: z.string(), count: z.number(), pct: z.number() }))
      .optional(),
  }),
  medical_antecedents: z.object({
    has_medical_pct: z.number(),
    has_ophthalmic_pct: z.number(),
    top_ophthalmic: z.array(_NamedCountSchema),
    top_medical: z.array(_NamedCountSchema).optional(),
  }),
  addiction: z.object({
    has_addiction_pct: z.number(),
    type_distribution: z.object({
      TABAGISME_pct: z.number(),
      ALCOOL_pct: z.number(),
      AUTRES_pct: z.number(),
    }),
  }),
});

export const AnalyticsSymptomsFullSchema = z.object({
  filters: AnalyticsFiltersSchema,
  sample_size: z.number(),
  no_symptom_pct: z.number(),
  symptom_distribution: z.array(
    z.object({ symptom: z.string(), count: z.number(), pct: z.number() }),
  ),
  diplopie_detail: z.object({
    sample_size: z.number(),
    monoculaire_pct: z.number(),
    binoculaire_pct: z.number(),
  }),
  strabisme_detail: z.object({
    sample_size: z.number(),
    convergent_pct: z.number(),
    divergent_pct: z.number(),
    od_pct: z.number(),
    og_pct: z.number(),
    odg_pct: z.number(),
  }),
});

const _SegmentStatsSchema = <T extends z.ZodRawShape>(extraFields: T) =>
  z.object({
    sample_size: z.number(),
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
      eyes_pct: z.number(),
      patients: z.number(),
      patients_pct: z.number(),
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
      normal_pct: z.number(),
      opaque_pct: z.number(),
      pseudophakie_pct: z.number(),
      colobome_pct: z.number(),
      aphakie_pct: z.number(),
    }),
    cornee: _SegmentStatsSchema({
      normal_pct: z.number(),
      opacite_axe_pct: z.number(),
      opacite_peripherie_pct: z.number(),
      opacite_totale_pct: z.number(),
    }),
  }),
  posterior: z.object({
    segment_distribution: z.record(z.number()),
    papille: _SegmentStatsSchema({
      normale_pct: z.number(),
      excavation_elargie_pct: z.number(),
      atrophie_pct: z.number(),
      oedeme_pct: z.number(),
    }),
    macula: _SegmentStatsSchema({
      normal_pct: z.number(),
      dmla_pct: z.number(),
      oedeme_pct: z.number(),
      cicatrice_pct: z.number(),
    }),
    vaisseaux_retiniens: _SegmentStatsSchema({
      normaux_pct: z.number(),
      arteriosclerose_pct: z.number(),
      ovr_pct: z.number(),
      oar_pct: z.number(),
    }),
    retine_peripherique: _SegmentStatsSchema({
      normal_pct: z.number(),
      dehiscence_pct: z.number(),
      hemorragie_pct: z.number(),
    }),
  }),
});

const _CoverTestSchema = z.object({
  sample_size: z.number(),
  orthotropie_pct: z.number(),
  tropie_pct: z.number(),
  phorie_pct: z.number(),
});

export const AnalyticsPediatricSchema = z.object({
  filters: AnalyticsFiltersSchema,
  sample_size: z.number(),
  alignment: z.object({
    orthotropie_pct: z.number(),
    esotropie_pct: z.number(),
    exotropie_pct: z.number(),
    distribution: z.record(z.number()),
  }),
  stereopsis_lang_ii: z.object({
    tested_pct: z.number(),
    success_count: z.number(),
    success_pct: z.number(),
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
    drivers_with_accident_pct: z.number(),
    corporel_dommage_pct: z.number(),
    materiel_dommage_pct: z.number(),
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
