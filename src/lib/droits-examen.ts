import { CAPABILITY, hasCapability, useMyCapabilities } from './capabilities';

/**
 * Ce qu'une personne peut faire d'un examen, d'après les capacités du serveur.
 *
 * `saisir` : elle saisit des mesures, donc elle « reprend » un examen en cours.
 * L'accueil, lui, ne fait que l'ouvrir. `voirConclusion` : un examen terminé
 * s'ouvre sur sa conclusion seulement pour qui la rédige.
 */
export function useDroitsExamen() {
  const { data } = useMyCapabilities();
  return {
    saisir:
      hasCapability(data, CAPABILITY.EXAMS_TECHNICAL_WRITE) ||
      hasCapability(data, CAPABILITY.EXAMS_CLINICAL_WRITE),
    voirConclusion: hasCapability(data, CAPABILITY.EXAMS_CONCLUSION_WRITE),
    creer: hasCapability(data, CAPABILITY.EXAMS_CREATE),
  };
}

export interface ExamenOuvrable {
  id: number;
  estAdulte: boolean;
  termine: boolean | undefined;
}

export function lienExamen(
  { id, estAdulte, termine }: ExamenOuvrable,
  voirConclusion: boolean,
): string {
  const adresse = `/exams/${estAdulte ? 'adult' : 'child'}/${id}`;
  return termine && voirConclusion ? `${adresse}?section=conclusion` : adresse;
}
