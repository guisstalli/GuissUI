import { useQuery } from '@tanstack/react-query';

import { paths } from '@/config/paths';
import { api } from '@/lib/api-client';
import { fetchAllPages, type PageEnvelope } from '@/lib/fetch-all-pages';
import { aujourdhui } from '@/utils/dates-fr';

export type EtatExamen = 'cours' | 'termine';
type TypeExamen = 'adulte' | 'enfant' | 'conducteur';

export type ExamenDuJour = {
  cle: string;
  href: string;
  nom: string;
  type: TypeExamen;
  etat: EtatExamen;
  /** Date et heure de création, rendues par l'API. */
  cree: string;
  site: string | null;
};

type ExamenApi = {
  id: number;
  patient_name: string;
  created: string;
  site_libelle?: string | null;
};

const PAR_PAGE = 100;

/**
 * Examens du jour, tous types, du plus récent au plus ancien. L'API a une liste
 * par type et ne rend pas l'état d'un examen d'enfant, mais sait filtrer
 * dessus : on lit donc chaque type et chaque état à part, comme la liste
 * Examens.
 */
async function lireExamensDuJour(
  jour: string,
  site: number | undefined,
): Promise<ExamenDuJour[]> {
  const lire = async (
    type: TypeExamen,
    etat: EtatExamen,
  ): Promise<ExamenDuJour[]> => {
    const enfant = type === 'enfant';
    const { results } = await fetchAllPages<ExamenApi>(
      (page) =>
        api.get<PageEnvelope<ExamenApi>>(
          `/depistage/examens/${enfant ? 'enfants' : 'adultes'}/`,
          {
            params: {
              ...(!enfant && { is_driver: type === 'conducteur' }),
              is_completed: etat === 'termine',
              created_after: jour,
              site,
              ...page,
            },
          },
        ),
      PAR_PAGE,
    );
    const route = enfant ? paths.exams.child : paths.exams.adult;
    return results.map((examen) => ({
      cle: `${enfant ? 'enfant' : 'adulte'}-${examen.id}`,
      href: route.detail.getHref(examen.id),
      nom: examen.patient_name,
      type,
      etat,
      cree: examen.created,
      site: examen.site_libelle ?? null,
    }));
  };
  const types: TypeExamen[] = ['adulte', 'conducteur', 'enfant'];
  const lus = await Promise.all(
    types.flatMap((type) => [lire(type, 'cours'), lire(type, 'termine')]),
  );
  // Un examen terminé entre deux lectures est dans les deux : il reste une fois.
  const uniques = new Map(lus.flat().map((examen) => [examen.cle, examen]));
  return Array.from(uniques.values()).sort((a, b) =>
    b.cree.localeCompare(a.cree),
  );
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
