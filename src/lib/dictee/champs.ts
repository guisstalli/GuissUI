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

/** Fragment optionnel des corps d'enregistrement d'examen (D19) : trace « dicté non relu », jamais le texte. */
export type DicteeRelecturePayload = {
  dictee_non_relue?: DicteeChamp[];
  dictee_relue?: DicteeChamp[];
};

/** Ajoute la marque de relecture au corps d'un enregistrement, sans rien ajouter quand il n'y a rien à tracer. */
export function avecRelecture<T extends object>(
  data: T,
  relecture: DicteeRelecturePayload,
): T & DicteeRelecturePayload {
  return { ...data, ...relecture };
}

/** Libellés lisibles des champs dictables (miroir de `CHAMPS` côté API). */
export const DICTEE_CHAMP_LIBELLES: Record<DicteeChamp, string> = {
  'conclusion.observation': 'Conclusion : observation',
  'biomicroscopie_posterieure.observation':
    'Biomicroscopie postérieure : observation',
  'biomicroscopie_posterieure.precisions':
    'Biomicroscopie postérieure : précisions',
  'biomicroscopie_anterieure.precisions':
    'Biomicroscopie antérieure : précisions',
  'plaintes.autre': 'Plaintes : autre',
  'ordonnance.notes_generales': 'Ordonnance : notes générales',
  'commentaire.corps': "Commentaire d'examen",
  'enfant.reflet_pupillaire_detail': 'Enfant : précision du reflet pupillaire',
  'enfant.fond_oeil_detail': "Enfant : précision du fond d'œil",
};

export function libelleDicteeChamp(cle: string): string {
  return (DICTEE_CHAMP_LIBELLES as Record<string, string>)[cle] ?? cle;
}
