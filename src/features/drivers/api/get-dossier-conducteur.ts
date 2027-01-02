import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { Driver, PaginatedDrivers } from '../types/schemas';

/** Dossier conducteur d'un patient. `archive` : statut retiré, à rendre tel quel. */
export type DossierConducteur =
  | { etat: 'aucun' }
  | { etat: 'actif'; driver: Driver }
  | { etat: 'archive'; driverId: number };

type Patient = {
  id: number;
  numero_identifiant: string;
  has_driver?: boolean;
};

/**
 * La fiche du patient ne donne pas le numéro de son dossier conducteur, mais la
 * liste oui : on l'y cherche par l'identifiant, unique. Un dossier archivé
 * garde `has_driver` vrai et répond 404 : c'est ce qui le distingue.
 */
export const getDossierConducteur = async (
  patient: Patient,
): Promise<DossierConducteur> => {
  const { results } = await api.get<{
    results: { id: number; driver_id?: number | null }[];
  }>('/depistage/patients/', {
    params: { search: patient.numero_identifiant, limit: 20 },
  });
  const driverId = results.find(({ id }) => id === patient.id)?.driver_id;
  if (!driverId) return { etat: 'aucun' };
  try {
    const driver = await api.get<Driver>(`/conducteurs/${driverId}/`, {
      silentStatusCodes: [404],
    });
    return { etat: 'actif', driver };
  } catch (erreur) {
    if ((erreur as { status?: number }).status === 404) {
      return { etat: 'archive', driverId };
    }
    throw erreur;
  }
};

/** Clé sous `['drivers']` : toute écriture sur un conducteur la périme. */
export const dossierConducteurQueryOptions = (patient: Patient | undefined) =>
  queryOptions({
    queryKey: ['drivers', 'du-patient', patient?.id, patient?.has_driver],
    queryFn: () => getDossierConducteur(patient as Patient),
    enabled: Boolean(patient?.has_driver),
  });

export const useDossierConducteur = (patient: Patient | undefined) => {
  const requete = useQuery(dossierConducteurQueryOptions(patient));
  return {
    ...requete,
    dossier:
      patient && !patient.has_driver
        ? ({ etat: 'aucun' } as const)
        : requete.data,
  };
};

/**
 * Conducteur actif qui porte déjà ce numéro de permis. Un dossier archivé ou à
 * la corbeille n'est pas trouvé : l'API refusera alors à l'enregistrement.
 */
export const usePermisDejaPris = (
  numero: string,
  saufPatientId?: number,
): { id: number; nom: string } | null => {
  const cherche = numero.trim();
  const { data } = useQuery({
    queryKey: ['drivers', 'permis', cherche],
    queryFn: () =>
      api.get<PaginatedDrivers>('/conducteurs/', {
        params: { search: cherche, limit: 20 },
        silentErrors: true,
        silentForbidden: true,
      }),
    enabled: cherche.length >= 4,
    staleTime: 60_000,
    retry: false,
  });
  const trouve = data?.results.find(
    ({ numero_permis, patient }) =>
      numero_permis.toUpperCase() === cherche.toUpperCase() &&
      patient.id !== saufPatientId,
  );
  return trouve
    ? { id: trouve.patient.id, nom: trouve.patient.full_name }
    : null;
};
