import {
  EXAMEN_AUTRE,
  RAISONS_VISITE,
  type RaisonVisite,
} from '../types/motifs';
import { type IdentiteRdv, IdentiteRdvSchema } from '../types/schemas';

/** Ce que la personne a choisi en appuyant sur la page. */
export interface ChoixRdv {
  raison: RaisonVisite | null;
  examen: string;
  /** Motif écrit à la main, pour l'examen « Autre ». */
  precision: string;
  date: string;
  heure: string;
}

export const CHOIX_VIDE: ChoixRdv = {
  raison: null,
  examen: '',
  precision: '',
  date: '',
  heure: '',
};

/** Le motif envoyé à l'API, vide tant qu'il n'est pas complet. */
export function motifEnvoye({ raison, examen, precision }: ChoixRdv): string {
  if (raison !== 'examen')
    return RAISONS_VISITE.find(({ cle }) => cle === raison)?.motif ?? '';
  return examen === EXAMEN_AUTRE ? precision.trim() : examen;
}

/** Le motif tel que le récapitulatif l'écrit. */
export function motifAffiche(choix: ChoixRdv): string {
  const raison = RAISONS_VISITE.find(({ cle }) => cle === choix.raison);
  if (!raison) return 'Motif à choisir';
  if (raison.cle !== 'examen') return raison.titre;
  return motifEnvoye(choix) || raison.titre;
}

/** Ce qui manque pour avoir un jour et une heure. */
export function ceQuiManqueAuCreneau({ date, heure }: ChoixRdv): string {
  if (!date) return 'Choisissez un jour.';
  return heure ? '' : 'Choisissez une heure.';
}

/** La prochaine chose à faire, ou une chaîne vide quand tout est prêt. */
export function ceQuiManque(choix: ChoixRdv, identite: IdentiteRdv): string {
  if (!choix.raison) return 'Dites d’abord pourquoi vous venez.';
  if (choix.raison === 'examen' && !choix.examen)
    return 'Choisissez l’examen demandé.';
  if (!motifEnvoye(choix)) return 'Précisez l’examen demandé.';
  const creneau = ceQuiManqueAuCreneau(choix);
  if (creneau) return creneau;
  if (!identite.prenom.trim() && !identite.nom.trim())
    return 'Il manque le prénom et le nom.';
  const lu = IdentiteRdvSchema.safeParse(identite);
  return lu.success ? '' : (lu.error.issues[0]?.message ?? '');
}
