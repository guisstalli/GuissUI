/**
 * Tests — AccidentsRecall (rappel des accidents à l'examen)
 *
 * L'examen ne saisit plus les accidents : il les relit et fait confirmer qu'ils
 * n'ont pas changé.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

vi.mock('next-auth/react', async () => {
  const actual =
    await vi.importActual<typeof import('next-auth/react')>('next-auth/react');
  return {
    ...actual,
    getSession: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
  };
});

import { AccidentsRecall } from '../accidents-recall';

const URL = `${env.API_URL}/conducteurs/exams/7/accidents-confirmation/`;

const FICHE = {
  nombre_accidents: 2,
  date_dernier_accident: '2025-03-04',
  tranche_horaire: null,
  corporel_dommage: true,
  corporel_dommage_type: 'itt 1 semaine',
  materiel_dommage: null,
  materiel_dommage_type: null,
  accidents_confirmes_le: null,
};

function renderRecall() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AccidentsRecall examId={7} />
    </QueryClientProvider>,
  );
}

describe('AccidentsRecall', () => {
  test('relit les accidents de la fiche, sans champ de saisie', async () => {
    server.use(
      http.get(URL, () =>
        HttpResponse.json({
          accidents: FICHE,
          confirme_a_cet_examen: false,
          confirme_le: null,
          confirme_par: null,
        }),
      ),
    );
    renderRecall();

    expect(await screen.findByText('2')).toBeInTheDocument();
    expect(screen.getByText('Oui (1 semaine)')).toBeInTheDocument();
    expect(screen.getByText('04/03/2025')).toBeInTheDocument();
    // Dommage matériel jamais posé : « Non renseigné », pas « Non ».
    expect(screen.getByText('Non renseigné')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
  });

  test('« Rien n a changé » consigne la confirmation', async () => {
    let confirme = false;
    server.use(
      http.get(URL, () =>
        HttpResponse.json({
          accidents: FICHE,
          confirme_a_cet_examen: confirme,
          confirme_le: confirme ? '2026-12-15T09:30:00Z' : null,
          confirme_par: confirme ? 3 : null,
        }),
      ),
      http.post(URL, () => {
        confirme = true;
        return HttpResponse.json({
          accidents: FICHE,
          confirme_a_cet_examen: true,
          confirme_le: '2026-12-15T09:30:00Z',
          confirme_par: 3,
        });
      }),
    );
    const user = userEvent.setup();
    renderRecall();

    await user.click(
      await screen.findByRole('button', { name: /rien n.a changé/i }),
    );

    await waitFor(() =>
      expect(screen.getByText(/confirmés à cet examen/i)).toBeInTheDocument(),
    );
    expect(
      screen.queryByRole('button', { name: /rien n.a changé/i }),
    ).not.toBeInTheDocument();
  });

  test('un patient qui n est pas conducteur ne casse pas l examen', async () => {
    server.use(
      http.get(URL, () =>
        HttpResponse.json(
          { detail: "Ce patient n'est pas un conducteur." },
          { status: 400 },
        ),
      ),
    );
    renderRecall();

    expect(
      await screen.findByText(/ne sont pas disponibles/i),
    ).toBeInTheDocument();
  });
});
