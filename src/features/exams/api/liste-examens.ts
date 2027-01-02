import {
  keepPreviousData,
  queryOptions,
  useQuery,
} from '@tanstack/react-query';

import { api } from '@/lib/api-client';
import type { TypePatient } from '@/utils/fiche-patient';

/**
 * L'API a deux listes d'examens, adultes et enfants, et celle des enfants ne dit
 * pas si l'examen est terminé. On lit donc un flux par type et par état, chacun
 * déjà trié du plus récent au plus ancien, et on les fusionne page par page.
 */
const TYPES: TypePatient[] = ['adulte', 'enfant', 'conducteur'];
const FLUX = TYPES.flatMap((type) =>
  [false, true].map((termine) => ({
    cle: `${type}-${termine}`,
    type,
    termine,
  })),
);
type Flux = (typeof FLUX)[number];

export interface ExamenListe {
  id: number;
  numero_examen: string;
  patient: number;
  patient_name: string;
  site: number | null;
  site_libelle: string | null;
  created: string;
  type: TypePatient;
  termine: boolean;
}

/** Où chaque flux commence pour une page donnée ; absent vaut 0. */
export type DebutPage = Record<string, number>;

export interface FiltresExamens {
  type?: TypePatient;
  termine?: boolean;
  recherche?: string;
  /** AAAA-MM-JJ : rien d'antérieur. */
  depuis?: string;
}

interface PageFlux {
  count: number;
  results: Omit<ExamenListe, 'type' | 'termine'>[];
}

export interface PageExamens {
  examens: ExamenListe[];
  /** Examens du type et de la période, quel que soit l'état choisi. */
  enCours: number;
  termines: number;
  /** Début de la page suivante. */
  suivante: DebutPage;
}

/** Fusionne des flux déjà triés et dit où chacun reprend à la page suivante. */
export function fusionner(
  flux: { cle: string; examens: ExamenListe[] }[],
  debut: DebutPage,
  taille: number,
): Pick<PageExamens, 'examens' | 'suivante'> {
  const suivante = { ...debut };
  const examens = flux
    .flatMap(({ cle, examens: lus }) => lus.map((examen) => ({ cle, examen })))
    .sort((a, b) => Date.parse(b.examen.created) - Date.parse(a.examen.created))
    .slice(0, taille)
    .map(({ cle, examen }) => {
      suivante[cle] = (suivante[cle] ?? 0) + 1;
      return examen;
    });
  return { examens, suivante };
}

const lireFlux = (
  { type, termine }: Flux,
  { recherche, depuis }: FiltresExamens,
  limit: number,
  offset: number,
): Promise<PageFlux> =>
  api.get(`/depistage/examens/${type === 'enfant' ? 'enfants' : 'adultes'}/`, {
    params: {
      ...(type !== 'enfant' && { is_driver: type === 'conducteur' }),
      is_completed: termine,
      search: recherche,
      created_after: depuis,
      limit,
      offset,
    },
  });

export async function getListeExamens(
  filtres: FiltresExamens,
  debut: DebutPage,
  taille: number,
): Promise<PageExamens> {
  // Un seul flux en échec fait échouer la page : une liste amputée passerait
  // pour complète.
  const lus = await Promise.all(
    FLUX.filter(({ type }) => !filtres.type || type === filtres.type).map(
      async (flux) => {
        const montre =
          filtres.termine === undefined || filtres.termine === flux.termine;
        const page = await (montre
          ? lireFlux(flux, filtres, taille, debut[flux.cle] ?? 0)
          : lireFlux(flux, filtres, 1, 0));
        return {
          ...flux,
          total: page.count,
          examens: montre
            ? page.results.map((examen) => ({
                ...examen,
                type: flux.type,
                termine: flux.termine,
              }))
            : [],
        };
      },
    ),
  );
  const compter = (termine: boolean) =>
    lus
      .filter((flux) => flux.termine === termine)
      .reduce((somme, { total }) => somme + total, 0);
  return {
    ...fusionner(lus, debut, taille),
    enCours: compter(false),
    termines: compter(true),
  };
}

const listeExamensQueryOptions = (
  filtres: FiltresExamens,
  debut: DebutPage,
  taille: number,
) =>
  queryOptions({
    queryKey: ['exams', 'liste', filtres, debut, taille],
    queryFn: () => getListeExamens(filtres, debut, taille),
    placeholderData: keepPreviousData,
    // Un examen vient peut-être d'être terminé sur sa page.
    staleTime: 0,
  });

export const useListeExamens = (
  filtres: FiltresExamens,
  debut: DebutPage,
  taille: number,
) => useQuery(listeExamensQueryOptions(filtres, debut, taille));
