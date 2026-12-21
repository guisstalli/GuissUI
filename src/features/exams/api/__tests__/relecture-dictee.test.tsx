import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import React from 'react';
import { describe, expect, it } from 'vitest';

import { DicteeNonRelueNotice } from '@/components/ui/dictation/dictee-non-relue-notice';
import {
  DicteeReviewProvider,
  useDicteeReview,
} from '@/components/ui/dictation/dictee-review-context';
import { server } from '@/testing/mocks/server';

import { useUpdateSection } from '../adult/mutations';
import { useUpdateClinicalData } from '../child/mutations';

const API_URL = 'http://localhost:8000';
const examen = { id: 42, numero_examen: 'EX-1', is_completed: false };

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return (
    <QueryClientProvider client={qc}>
      <DicteeReviewProvider>{children}</DicteeReviewProvider>
    </QueryClientProvider>
  );
}

function useEnsemble() {
  return {
    review: useDicteeReview(),
    section: useUpdateSection(),
    enfant: useUpdateClinicalData(),
  };
}

describe("marque « dicté non relu » à l'enregistrement", () => {
  it('joint dictee_non_relue au corps de la section adulte, sans bloquer', async () => {
    let corps: unknown;
    server.use(
      http.patch(
        `${API_URL}/depistage/examens/adultes/:id/section/`,
        async ({ request }) => {
          corps = await request.json();
          return HttpResponse.json(examen);
        },
      ),
    );
    const { result } = renderHook(useEnsemble, { wrapper });
    act(() => result.current.review.mark('conclusion.observation'));

    act(() =>
      result.current.section.mutate({
        id: 42,
        data: { section: 'conclusion', data: {} } as never,
      }),
    );

    await waitFor(() => expect(result.current.section.isSuccess).toBe(true));
    expect(corps).toMatchObject({
      section: 'conclusion',
      dictee_non_relue: ['conclusion.observation'],
    });
  });

  it('envoie dictee_relue quand le champ a été relu, et rien sans dictée', async () => {
    const corps: unknown[] = [];
    server.use(
      http.put(
        `${API_URL}/depistage/examens/enfants/:id/clinical/`,
        async ({ request }) => {
          corps.push(await request.json());
          return HttpResponse.json(examen);
        },
      ),
    );
    const { result } = renderHook(useEnsemble, { wrapper });

    act(() => result.current.enfant.mutate({ id: 7, data: { a: 1 } }));
    await waitFor(() => expect(result.current.enfant.isSuccess).toBe(true));
    expect(corps[0]).toEqual({ a: 1 });

    // Relecture explicite (D19 / P1-33) : le champ part dans dictee_relue.
    act(() => result.current.review.mark('enfant.fond_oeil_detail'));
    act(() => result.current.review.markReviewed('enfant.fond_oeil_detail'));
    act(() => result.current.enfant.mutate({ id: 7, data: { a: 2 } }));
    await waitFor(() => expect(corps).toHaveLength(2));
    expect(corps[1]).toEqual({
      a: 2,
      dictee_relue: ['enfant.fond_oeil_detail'],
    });
  });

  it("un retrait sans relecture (clear) ne déclare pas le champ relu", async () => {
    const corps: unknown[] = [];
    server.use(
      http.put(
        `${API_URL}/depistage/examens/enfants/:id/clinical/`,
        async ({ request }) => {
          corps.push(await request.json());
          return HttpResponse.json(examen);
        },
      ),
    );
    const { result } = renderHook(useEnsemble, { wrapper });

    act(() => result.current.review.mark('enfant.fond_oeil_detail'));
    act(() => result.current.review.clear('enfant.fond_oeil_detail'));
    act(() => result.current.enfant.mutate({ id: 7, data: { a: 3 } }));
    await waitFor(() => expect(corps).toHaveLength(1));
    expect(corps[0]).toEqual({ a: 3 });
  });
});

describe('DicteeNonRelueNotice', () => {
  it('affiche la mention en lecture avec les libellés', () => {
    render(
      <DicteeNonRelueNotice
        champs={['plaintes.autre', 'conclusion.observation']}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Dicté non relu');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Plaintes : autre, Conclusion : observation',
    );
  });

  it("reste muette quand rien n'est à signaler", () => {
    const { container } = render(<DicteeNonRelueNotice champs={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
