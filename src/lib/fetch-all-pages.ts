export type PageEnvelope<T> = {
  count: number;
  next?: string | null;
  previous?: string | null;
  results: T[];
};

/** Garde-fou : au-delà, on s'arrête et on laisse l'appelant signaler la troncature. */
const MAX_PAGES = 10;

/**
 * Charge toutes les pages d'un endpoint LimitOffsetPagination (offset croissant)
 * et renvoie une enveloppe unique. `count` reste celui du serveur : si le
 * garde-fou coupe la liste, `results.length < count` et l'appelant peut le dire.
 */
export async function fetchAllPages<T>(
  fetchPage: (page: {
    limit: number;
    offset: number;
  }) => Promise<PageEnvelope<T>>,
  limit: number,
): Promise<PageEnvelope<T>> {
  const first = await fetchPage({ limit, offset: 0 });
  const results = [...(first.results ?? [])];
  let pages = 1;
  while (
    results.length < first.count &&
    pages < MAX_PAGES &&
    (first.results ?? []).length > 0
  ) {
    const page = await fetchPage({ limit, offset: results.length });
    if (!page.results?.length) break;
    results.push(...page.results);
    pages += 1;
  }
  return { count: first.count, next: null, previous: null, results };
}
