import { Eye, FileText, Stethoscope } from 'lucide-react';

export const BASE_SECTIONS = [
  { id: 'technical' as const, title: 'Examen Technique', icon: Eye },
  { id: 'clinical' as const, title: 'Examen Clinique', icon: Stethoscope },
  { id: 'conclusion' as const, title: 'Conclusion', icon: FileText },
];

export const SECTIONS_ALLOWED = [
  'technical',
  'clinical',
  'conclusion',
  'experience',
];
// `pachymetry` retiré : l'onglet est fusionné dans `tension`. Le laisser
// autorisé ferait sélectionner un onglet inexistant depuis une URL ou un
// localStorage d'avant la fusion — panneau vide, sans message.
export const TECHNICAL_SUBS = ['acuity', 'refraction', 'tension'];
export const CLINICAL_SUBS = [
  'plaintes',
  'biomicroscopy',
  'perimetry',
  'attachments',
];
