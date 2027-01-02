export type Section =
  | 'antecedents'
  | 'technical'
  | 'clinical'
  | 'complementary'
  | 'conclusion';
export type TechnicalSubsection = 'acuity' | 'refraction' | 'tension';
export type ComplementarySubsection =
  | 'plaintes'
  | 'biomicroscopy'
  | 'perimetry'
  | 'attachments';

export const SECTIONS_ALLOWED = [
  'antecedents',
  'technical',
  'clinical',
  'complementary',
  'conclusion',
];
export const TECHNICAL_SUBS = ['acuity', 'refraction', 'tension'];
export const COMPLEMENTARY_SUBS = [
  'plaintes',
  'biomicroscopy',
  'perimetry',
  'attachments',
];
