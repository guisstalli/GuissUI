import { z } from 'zod';

/**
 * Protocole de finalisation (réponse de la Pre, 17/10) : une mesure exigée par
 * le profil de l'examen mais absente n'EMPÊCHE pas la finalisation, elle exige
 * un MOTIF. Les codes sont ceux de l'API (`apps/depistage/protocole.py`).
 */
export const MESURES_LABELS: Record<string, string> = {
  acuite: 'Acuité visuelle',
  refraction: 'Réfraction',
  tension: 'Tension oculaire',
  pachymetrie: 'Pachymétrie',
  clinique: 'Volet clinique',
  conclusion: 'Conclusion',
  reflet: 'Reflet pupillaire',
  champ_visuel: 'Champ visuel (Esterman)',
  biomicroscopie: 'Biomicroscopie',
  conduite: 'Fiche de conduite',
};

/**
 * Motif prédéfini : la mesure existe, mais le dossier papier ne la porte pas
 * (centres qui saisissent après coup). Libellé STABLE côté API : les agrégats
 * par campagne comptent à part ces mesures, distinctes d'un refus ou d'une
 * panne. Ne pas le reformuler.
 */
export const MOTIF_DOSSIER_PAPIER = 'Non disponible sur le dossier papier';

/** Motif par code de mesure, tel que l'API l'attend. */
export type MesuresNonFaites = Record<string, string>;

const ErreurMesuresManquantesSchema = z.object({
  mesures_manquantes: z.array(z.string()).min(1),
});

/**
 * Les mesures exigées sans motif, si l'erreur de finalisation est de ce type
 * (400 portant `mesures_manquantes`) ; sinon `null`.
 */
export function extraireMesuresManquantes(erreur: unknown): string[] | null {
  if (typeof erreur !== 'object' || erreur === null || !('data' in erreur)) {
    return null;
  }
  const lu = ErreurMesuresManquantesSchema.safeParse(
    (erreur as { data: unknown }).data,
  );
  return lu.success ? lu.data.mesures_manquantes : null;
}
