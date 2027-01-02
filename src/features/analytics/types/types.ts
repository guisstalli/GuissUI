import { z } from 'zod';

import {
  AnalyticsFiltersSchema,
  AnalyticsOverviewSchema,
  AnalyticsTimelineSchema,
  AnalyticsSitesSchema,
  AnalyticsGlaucomaSchema,
  AnalyticsVisualAcuitySchema,
  AnalyticsRefractionSchema,
  AnalyticsOcularTensionSchema,
  AnalyticsPachymetrySchema,
  AnalyticsSymptomsSchema,
  AnalyticsRiskFactorsSchema,
  AnalyticsBiomicroscopySchema,
  AnalyticsPediatricSchema,
  AnalyticsVisualFieldSchema,
  SexSchema,
} from './schemas';

export type Sex = z.infer<typeof SexSchema>;
export type AnalyticsFilters = z.infer<typeof AnalyticsFiltersSchema>;

export const DEFAULT_ANALYTICS_FILTERS: AnalyticsFilters = {
  analytics_scope: 'population',
  exam_type: 'all',
  age_band: 'all',
  exam_scope: 'all',
};

export type AnalyticsOverview = z.infer<typeof AnalyticsOverviewSchema>;
export type AnalyticsTimeline = z.infer<typeof AnalyticsTimelineSchema>;
export type AnalyticsSites = z.infer<typeof AnalyticsSitesSchema>;
export type AnalyticsGlaucoma = z.infer<typeof AnalyticsGlaucomaSchema>;
export type AnalyticsVisualAcuity = z.infer<typeof AnalyticsVisualAcuitySchema>;
export type AnalyticsRefraction = z.infer<typeof AnalyticsRefractionSchema>;
export type AnalyticsOcularTension = z.infer<
  typeof AnalyticsOcularTensionSchema
>;
export type AnalyticsPachymetry = z.infer<typeof AnalyticsPachymetrySchema>;
export type AnalyticsSymptoms = z.infer<typeof AnalyticsSymptomsSchema>;
export type AnalyticsRiskFactors = z.infer<typeof AnalyticsRiskFactorsSchema>;
export type AnalyticsBiomicroscopy = z.infer<
  typeof AnalyticsBiomicroscopySchema
>;
export type AnalyticsPediatric = z.infer<typeof AnalyticsPediatricSchema>;
export type AnalyticsVisualField = z.infer<typeof AnalyticsVisualFieldSchema>;
