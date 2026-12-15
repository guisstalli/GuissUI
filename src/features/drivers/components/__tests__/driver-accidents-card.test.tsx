/**
 * Tests — DriverAccidentsCard (accidents portés par la fiche conducteur)
 *
 * Décision Q5 : les accidents se saisissent UNE fois, sur la fiche. Les trois
 * états (oui / non / non renseigné) comptent : « non renseigné » ne doit jamais
 * partir en « non ».
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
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

import type { DriverAccidents } from '../../types/accidents';
import { DriverAccidentsCard } from '../driver-accidents-card';

function renderCard(accidents: DriverAccidents) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <DriverAccidentsCard driverId={12} accidents={accidents} />
    </QueryClientProvider>,
  );
}

function capturerPatch() {
  const corps: unknown[] = [];
  server.use(
    http.patch(
      `${env.API_URL}/conducteurs/12/accidents/`,
      async ({ request }) => {
        const body = await request.json();
        corps.push(body);
        return HttpResponse.json(body);
      },
    ),
  );
  return corps;
}

describe('DriverAccidentsCard — lecture', () => {
  test('une fiche vierge affiche « Non renseigné », pas « Non »', () => {
    renderCard({});

    expect(screen.getByText('Dommage corporel').nextSibling).toHaveTextContent(
      'Non renseigné',
    );
    expect(screen.getByText('Dommage matériel').nextSibling).toHaveTextContent(
      'Non renseigné',
    );
  });

  test('affiche la gravité quand le dommage est « oui »', () => {
    renderCard({
      nombre_accidents: 2,
      corporel_dommage: true,
      corporel_dommage_type: 'itt 2 à 3 semaines',
      materiel_dommage: false,
    });

    expect(screen.getByText('Dommage corporel').nextSibling).toHaveTextContent(
      'Oui — 2 à 3 semaines',
    );
    expect(screen.getByText('Dommage matériel').nextSibling).toHaveTextContent(
      'Non',
    );
  });
});

describe('DriverAccidentsCard — saisie', () => {
  test('la gravité n apparaît que si le dommage est « oui »', async () => {
    const user = userEvent.setup();
    renderCard({});
    await user.click(
      screen.getByRole('button', { name: /modifier les accidents/i }),
    );

    expect(
      screen.queryByText(/gravité du dommage corporel/i),
    ).not.toBeInTheDocument();

    const groupe = screen.getByRole('radiogroup', { name: 'Dommage corporel' });
    await user.click(await within(groupe).findByRole('radio', { name: 'Oui' }));

    expect(
      await screen.findByText(/gravité du dommage corporel/i),
    ).toBeInTheDocument();
  });

  test('envoie null (et non false) pour un dommage laissé « non renseigné »', async () => {
    const corps = capturerPatch();
    const user = userEvent.setup();
    renderCard({ nombre_accidents: 1 });
    await user.click(
      screen.getByRole('button', { name: /modifier les accidents/i }),
    );

    await user.click(screen.getByRole('button', { name: /enregistrer/i }));

    await waitFor(() => expect(corps).toHaveLength(1));
    expect(corps[0]).toMatchObject({
      nombre_accidents: 1,
      corporel_dommage: null,
      materiel_dommage: null,
    });
  });

  test('RÉGRESSION : repasser le dommage à « non » ne laisse pas partir son ancienne gravité', async () => {
    const corps = capturerPatch();
    const user = userEvent.setup();
    renderCard({
      corporel_dommage: true,
      corporel_dommage_type: 'itt 1 semaine',
    });
    await user.click(
      screen.getByRole('button', { name: /modifier les accidents/i }),
    );

    const groupe = screen.getByRole('radiogroup', { name: 'Dommage corporel' });
    await user.click(within(groupe).getByRole('radio', { name: 'Non' }));
    await user.click(screen.getByRole('button', { name: /enregistrer/i }));

    await waitFor(() => expect(corps).toHaveLength(1));
    expect(corps[0]).toMatchObject({
      corporel_dommage: false,
      corporel_dommage_type: null,
    });
  });

  test('refuse zéro accident avec une date de dernier accident', async () => {
    const corps = capturerPatch();
    const user = userEvent.setup();
    renderCard({ nombre_accidents: 0, date_dernier_accident: '2025-01-10' });
    await user.click(
      screen.getByRole('button', { name: /modifier les accidents/i }),
    );

    await user.click(screen.getByRole('button', { name: /enregistrer/i }));

    expect(
      await screen.findByText(/zéro accident est incompatible/i),
    ).toBeInTheDocument();
    expect(corps).toHaveLength(0);
  });
});
