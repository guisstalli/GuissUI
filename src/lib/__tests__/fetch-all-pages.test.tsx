import { describe, expect, test } from 'vitest';

import { fetchAllPages } from '../fetch-all-pages';

describe('fetchAllPages', () => {
  test('suit les pages suivantes avec offset jusqu au total', async () => {
    const pages: number[] = [];
    const all = Array.from({ length: 5 }, (_, i) => i);

    const res = await fetchAllPages<number>(async ({ limit, offset }) => {
      pages.push(offset);
      return { count: all.length, results: all.slice(offset, offset + limit) };
    }, 2);

    expect(res.results).toEqual(all);
    expect(res.count).toBe(5);
    expect(pages).toEqual([0, 2, 4]);
  });

  test('s arrête sur une page vide sans boucler', async () => {
    const res = await fetchAllPages<number>(
      async ({ offset }) => ({
        count: 10,
        results: offset === 0 ? [1, 2] : [],
      }),
      2,
    );

    expect(res.results).toEqual([1, 2]);
    expect(res.count).toBe(10);
  });
});
