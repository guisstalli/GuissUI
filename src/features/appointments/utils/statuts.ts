import type { RendezVous } from '../types/schemas';

/** Couleur du badge ; le mot est toujours écrit à côté. */
export const VARIANTE_STATUT = {
  en_attente: 'alerte',
  confirme: 'info',
  present: 'succes',
  absent: 'neutre',
  annule: 'danger',
} as const satisfies Record<RendezVous['statut'], string>;

export const nomPatient = ({
  patient_prenom,
  patient_nom,
}: Pick<RendezVous, 'patient_prenom' | 'patient_nom'>) =>
  `${patient_prenom} ${patient_nom}`.trim();
