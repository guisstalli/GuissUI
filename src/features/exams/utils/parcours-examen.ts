import type { EtapeExamen, IdEtape } from './etapes-examen';

/** Un écran du parcours : une étape, et son onglet quand elle en a. */
export interface Ecran {
  section: IdEtape;
  sub?: string;
}

/** Onglets enchaînés par « Enregistrer et continuer », dans l'ordre. */
const SUITES: Partial<Record<IdEtape, readonly string[]>> = {
  technical: ['acuity', 'refraction', 'tension'],
  clinical: ['plaintes', 'biomicroscopy', 'biomicroscopy_post', 'perimetry'],
};

export const TITRES_ECRANS: Record<string, string> = {
  acuity: 'Acuité visuelle',
  refraction: 'Réfraction',
  tension: 'Tension oculaire – Pachymétrie',
  plaintes: 'Plaintes',
  biomicroscopy: 'Biomicroscopie',
  biomicroscopy_post: 'Segment postérieur',
  perimetry: 'Examens complémentaires',
  attachments: 'Fichiers joints',
  comments: 'Commentaires',
};

/** Blocs du formulaire montrés par un écran : ceux qu'il doit laisser justes. */
export const BLOCS_ECRANS: Record<string, readonly string[]> = {
  acuity: ['visualAcuity'],
  refraction: ['refraction', 'visualAcuity'],
  tension: ['ocularTension', 'pachymetry'],
  plaintes: ['plaintes'],
  biomicroscopy: ['od.bp_sg_anterieur', 'og.bp_sg_anterieur'],
  biomicroscopy_post: ['od.bp_sg_posterieur', 'og.bp_sg_posterieur'],
  perimetry: ['perimetry'],
};

const premierEcran = ({ id }: EtapeExamen): Ecran => ({
  section: id,
  sub: SUITES[id]?.[0],
});

/**
 * Écran qui suit, ou `null` à la fin du parcours de cette personne. En saisie,
 * on saute ce qu'elle ne peut que lire : le technicien finit sur la tension.
 */
export function ecranSuivant(
  etapes: readonly EtapeExamen[],
  { section, sub }: Ecran,
  { enLecture = false } = {},
): Ecran | null {
  const suite = SUITES[section] ?? [];
  const rang = suite.indexOf(sub ?? '');
  if (rang >= 0 && rang < suite.length - 1) {
    return { section, sub: suite[rang + 1] };
  }
  const suivante = etapes
    .slice(etapes.findIndex(({ id }) => id === section) + 1)
    .find(({ lectureSeule }) => enLecture || !lectureSeule);
  return suivante ? premierEcran(suivante) : null;
}

export function titreEcran(
  etapes: readonly EtapeExamen[],
  { section, sub }: Ecran,
): string {
  return (
    (sub && TITRES_ECRANS[sub]) ||
    (etapes.find(({ id }) => id === section)?.titre ?? '')
  );
}
