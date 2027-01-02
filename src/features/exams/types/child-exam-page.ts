export type Section =
  | 'antecedents'
  | 'technical'
  | 'clinical'
  | 'complementary'
  | 'conclusion';
export type TechnicalSubsection = 'acuity' | 'refraction' | 'tension';
export type ClinicalSubsection = 'visionBinoculaire' | 'clinicalCheck';
export type ComplementarySubsection =
  | 'plaintes'
  | 'biomicroscopy'
  | 'perimetry'
  | 'attachments';

export interface SectionStatus {
  technical: boolean;
  clinical: boolean;
  complementary: boolean;
  conclusion: boolean;
}

export const SECTIONS_ALLOWED = [
  'antecedents',
  'technical',
  'clinical',
  'complementary',
  'conclusion',
];
export const TECHNICAL_SUBS = ['acuity', 'refraction', 'tension'];
export const CLINICAL_SUBS = ['visionBinoculaire', 'clinicalCheck'];
export const COMPLEMENTARY_SUBS = [
  'plaintes',
  'biomicroscopy',
  'perimetry',
  'attachments',
];
