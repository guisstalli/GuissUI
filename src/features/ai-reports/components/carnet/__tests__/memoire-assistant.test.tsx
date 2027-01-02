import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor } from '@/testing/test-utils';

import { BoutonMemoireAssistant } from '../memoire-assistant';

const URL_MEMOIRE = `${env.API_URL}/ai-reports/memoire/`;

let items: { id: number; note: string; created_at: string }[];

beforeEach(() => {
  items = [
    {
      id: 1,
      note: 'Acuité en dixièmes',
      created_at: '2027-01-01T10:00:00Z',
    },
    {
      id: 2,
      note: 'Priorité Thiès',
      created_at: '2027-01-02T10:00:00Z',
    },
  ];
  server.use(
    http.get(URL_MEMOIRE, () =>
      HttpResponse.json({ notes: items.map((i) => i.note), items }),
    ),
    http.delete(`${URL_MEMOIRE}:id/`, ({ params }) => {
      items = items.filter((i) => i.id !== Number(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
    http.delete(URL_MEMOIRE, () => {
      const effacees = items.length;
      items = [];
      return HttpResponse.json({ effacees, simulation: false });
    }),
  );
});

describe('BoutonMemoireAssistant', () => {
  test('affiche les notes retenues et permet d’en oublier une seule', async () => {
    const user = rendrePage(<BoutonMemoireAssistant />);

    await user.click(screen.getByRole('button', { name: 'Mémoire' }));
    expect(await screen.findByText('Acuité en dixièmes')).toBeVisible();
    expect(screen.getByText('Priorité Thiès')).toBeVisible();

    await user.click(
      screen.getByRole('button', { name: 'Oublier : Priorité Thiès' }),
    );
    await waitFor(() =>
      expect(screen.queryByText('Priorité Thiès')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Acuité en dixièmes')).toBeVisible();
  });

  test('permet de tout effacer après confirmation', async () => {
    const user = rendrePage(<BoutonMemoireAssistant />);

    await user.click(screen.getByRole('button', { name: 'Mémoire' }));
    expect(await screen.findByText('Acuité en dixièmes')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Tout effacer' }));
    await user.click(screen.getByRole('button', { name: 'Confirmer' }));

    expect(
      await screen.findByText(
        "L'assistant n'a encore rien retenu pour votre compte.",
      ),
    ).toBeVisible();
  });
});
