/**
 * Champs de texte libre CLINIQUES où le micro peut apparaître. Miroir de `apps/dictee/champs.py` côté API.
 *
 * Jamais un nom, un téléphone, une adresse ni un numéro de dossier : l'audio ne se masque pas avant l'envoi au
 * fournisseur. Ajouter un champ ici ne suffit pas, l'API ne l'autorise que s'il figure dans son réglage
 * `dictee_champs_actifs`.
 */
export const DICTEE_CHAMPS = [
  'conclusion.observation',
  'biomicroscopie_posterieure.observation',
  'biomicroscopie_posterieure.precisions',
  'biomicroscopie_anterieure.precisions',
  'plaintes.autre',
  'ordonnance.notes_generales',
  'commentaire.corps',
  'enfant.reflet_pupillaire_detail',
  'enfant.fond_oeil_detail',
] as const;

export type DicteeChamp = (typeof DICTEE_CHAMPS)[number];
