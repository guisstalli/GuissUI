import { useQuery } from '@tanstack/react-query';

import { paths } from '@/config/paths';
import { getAdultExams } from '@/features/exams/api/adult/get-adult-exams';
import { getChildExams } from '@/features/exams/api/child/get-child-exams';
import type {
  ExamenAdult,
  ExamenChild,
  ExamsQueryParams,
} from '@/features/exams/types/types';
import { fetchAllPages } from '@/lib/fetch-all-pages';
import { aujourdhui } from '@/utils/dates-fr';

/**
 * L'API ne dit l'état que des examens d'adulte et de conducteur. Un examen
 * d'enfant n'a donc pas d'état ici : on ne le devine pas.
 */
export type EtatExamen = 'cours' | 'termine' | 'inconnu';

export type ExamenDuJour = {
  cle: string;
  href: string;
  nom: string;
  type: 'adulte' | 'enfant' | 'conducteur';
  etat: EtatExamen;
  /** Date et heure de création, rendues par l'API. */
  cree: string;
  site: string | null;
};

const adulte =
  (type: 'adulte' | 'conducteur') =>
  (examen: ExamenAdult): ExamenDuJour => ({
    cle: `adulte-${examen.id}`,
    href: paths.exams.adult.detail.getHref(examen.id),
    nom: examen.patient_name,
    type,
    etat: examen.is_completed ? 'termine' : 'cours',
    cree: examen.created,
    site: examen.site_libelle ?? null,
  });

const enfant = (examen: ExamenChild): ExamenDuJour => ({
  cle: `enfant-${examen.id}`,
  href: paths.exams.child.detail.getHref(examen.id),
  nom: examen.patient_name,
  type: 'enfant',
  etat: 'inconnu',
  cree: examen.created,
  site: examen.site_libelle ?? null,
});

const PAR_PAGE = 100;

/**
 * Examens du jour, tous types, du plus récent au plus ancien. L'API a une liste
 * par type, et ne dit « conducteur » que par son filtre : trois lectures.
 */
async function lireExamensDuJour(
  jour: string,
  site: number | undefined,
): Promise<ExamenDuJour[]> {
  const filtre = { created_after: jour, site } satisfies ExamsQueryParams;
  const adultes = (is_driver: boolean) =>
    fetchAllPages<ExamenAdult>(
      (page) => getAdultExams({ ...filtre, is_driver, ...page }),
      PAR_PAGE,
    );
  const [nonConducteurs, conducteurs, enfants] = await Promise.all([
    adultes(false),
    adultes(true),
    fetchAllPages<ExamenChild>(
      (page) => getChildExams({ ...filtre, ...page }),
      PAR_PAGE,
    ),
  ]);
  return [
    ...nonConducteurs.results.map(adulte('adulte')),
    ...conducteurs.results.map(adulte('conducteur')),
    ...enfants.results.map(enfant),
  ].sort((a, b) => b.cree.localeCompare(a.cree));
}

export const useExamensDuJour = (site: number | undefined) => {
  const jour = aujourdhui();
  return useQuery({
    queryKey: ['exams', 'du-jour', jour, site ?? 'tous'],
    queryFn: () => lireExamensDuJour(jour, site),
    // Plusieurs postes travaillent sur le même site : la liste se relit seule.
    refetchInterval: 60_000,
  });
};
