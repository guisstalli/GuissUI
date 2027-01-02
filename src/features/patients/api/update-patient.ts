import { api } from '@/lib/api-client';

import type { Patient, PatientUpdate } from '../types/types';

/**
 * Met à jour les seuls champs envoyés. La date de naissance n'y passe jamais :
 * elle a sa route, qui en garde le motif (`corrigerNaissance`).
 */
export const patchPatient = ({
  id,
  data,
}: {
  id: number;
  data: Omit<PatientUpdate, 'date_de_naissance'>;
}): Promise<Patient> =>
  api.patch<Patient>(`/depistage/patients/${id}/edit/`, data);
