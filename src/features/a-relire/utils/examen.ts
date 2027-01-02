import { paths } from '@/config/paths';
import { aujourdhui, plusJours } from '@/utils/dates-fr';

type Examen = { type_examen: 'adulte' | 'enfant'; examen_id: number };

export const lienExamen = ({ type_examen, examen_id }: Examen) =>
  type_examen === 'enfant'
    ? paths.exams.child.detail.getHref(examen_id)
    : paths.exams.adult.detail.getHref(examen_id);

export const LIBELLES_TYPE = { adulte: 'Adulte', enfant: 'Enfant' } as const;

/** « Nom Prénom », vide si l'API ne rend pas l'identité. */
export const nomPatient = ({
  patient_nom,
  patient_prenom,
}: {
  patient_nom?: string | null;
  patient_prenom?: string | null;
}) => [patient_nom, patient_prenom].filter(Boolean).join(' ');

/** « 15/10/2026 » pour « 2026-10-15 ». */
export const jourEcrit = (iso: string) => iso.split('-').reverse().join('/');

/** Premier jour des quatre dernières semaines, aujourd'hui compris. */
export const debutQuatreSemaines = () => plusJours(aujourdhui(), -27);
