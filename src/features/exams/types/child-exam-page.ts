import { ClipboardList, Eye, FileText, Stethoscope } from 'lucide-react';

export type Section = 'technical' | 'clinical' | 'complementary' | 'conclusion';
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

export const sections = [
  { id: 'technical' as const, title: 'Technique', icon: Eye },
  { id: 'clinical' as const, title: 'Clinique', icon: Stethoscope },
  {
    id: 'complementary' as const,
    title: 'Complémentaires',
    icon: ClipboardList,
  },
  { id: 'conclusion' as const, title: 'Conclusion', icon: FileText },
];

export const SECTIONS_ALLOWED = [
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
