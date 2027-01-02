export const SECTIONS_ALLOWED = [
  'antecedents',
  'experience',
  'technical',
  'clinical',
  'conclusion',
];
// `pachymetry` retiré : l'onglet est fusionné dans `tension`. Le laisser
// autorisé ferait sélectionner un onglet inexistant depuis une URL ou un
// localStorage d'avant la fusion — panneau vide, sans message.
export const TECHNICAL_SUBS = ['acuity', 'refraction', 'tension'];
export const CLINICAL_SUBS = [
  'plaintes',
  'biomicroscopy',
  'biomicroscopy_post',
  'perimetry',
  'attachments',
  'comments',
];
