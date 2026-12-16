import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import {
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';

import { CompteurARelire } from '../compteur-a-relire';
import { ListeARelire } from '../liste-a-relire';

const comptes = {
  total: 5,
  par_motif: {
    sans_conclusion: 3,
    signale_qualite: 1,
    drapeau_rouge: 2,
    conclusion_a_valider: 4,
    conclusion_a_viser: 6,
  },
  libelles: {
    sans_conclusion: 'Mesures faites, sans conclusion médicale',
    signale_qualite: "Signalé au médecin depuis l'écran Qualité",
    drapeau_rouge: "Drapeau rouge qu'aucun médecin n'a ouvert",
  },
};

const ligne = (surcharge: Record<string, unknown> = {}) => ({
  type_examen: 'adulte',
  examen_id: 12,
  numero_examen: 'EX-0012',
  patient_id: 4,
  site_id: 1,
  date: '2026-12-10',
  motifs: ['sans_conclusion'],
  ...surcharge,
});

const overview = () =>
  http.get(`${env.API_URL}/analytics/overview/`, () =>
    HttpResponse.json({ population: {}, a_relire: comptes }),
  );

const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

function rendre(
  props: Partial<React.ComponentProps<typeof ListeARelire>> = {},
) {
  return rtlRender(
    <QueryClientProvider client={client()}>
      <ListeARelire
        motif={null}
        page={1}
        onMotifChange={vi.fn()}
        onPageChange={vi.fn()}
        {...props}
      />
    </QueryClientProvider>,
  );
}

describe('Liste « À relire »', () => {
  test("un examen à deux motifs n'apparaît qu'une fois, avec ses deux pastilles", async () => {
    server.use(
      overview(),
      http.get(`${env.API_URL}/analytics/a-relire/`, () =>
        HttpResponse.json({
          count: 1,
          next: null,
          previous: null,
          results: [ligne({ motifs: ['sans_conclusion', 'drapeau_rouge'] })],
        }),
      ),
    );

    rendre();

    const lien = await screen.findByRole('link', { name: 'Examen EX-0012' });
    expect(lien).toHaveAttribute('href', '/exams/adult/12');
    expect(screen.getAllByRole('row')).toHaveLength(2); // en-tête + 1 examen
    // Les pastilles de la ligne, hors onglets (qui portent les mêmes libellés).
    const rangee = screen.getAllByRole('row')[1];
    expect(rangee).toHaveTextContent(
      'Mesures faites, sans conclusion médicale',
    );
    expect(rangee).toHaveTextContent(
      "Drapeau rouge qu'aucun médecin n'a ouvert",
    );
    expect(screen.getByRole('link', { name: 'Dossier n° 4' })).toHaveAttribute(
      'href',
      '/patients/4',
    );
  });

  test('une conclusion préparée par la saisie apparaît avec son motif (PRE-8)', async () => {
    server.use(
      overview(),
      http.get(`${env.API_URL}/analytics/a-relire/`, () =>
        HttpResponse.json({
          count: 1,
          next: null,
          previous: null,
          results: [
            ligne({ motifs: ['conclusion_a_valider', 'conclusion_a_viser'] }),
          ],
        }),
      ),
    );

    rendre();

    await screen.findByRole('link', { name: 'Examen EX-0012' });
    const rangee = screen.getAllByRole('row')[1];
    expect(rangee).toHaveTextContent('Conclusion préparée, à valider');
    expect(rangee).toHaveTextContent(
      'Conclusion saisie avant la règle, à viser',
    );
  });

  test('le rappel nomme les trois drapeaux rouges retenus', async () => {
    server.use(
      overview(),
      http.get(`${env.API_URL}/analytics/a-relire/`, () =>
        HttpResponse.json({
          count: 0,
          next: null,
          previous: null,
          results: [],
        }),
      ),
    );

    rendre();

    expect(await screen.findByText(/leucocorie/i)).toHaveTextContent(
      /haut risque de glaucome.*champ visuel déficitaire/i,
    );
  });

  test('un examen enfant ouvre le formulaire enfant', async () => {
    server.use(
      overview(),
      http.get(`${env.API_URL}/analytics/a-relire/`, () =>
        HttpResponse.json({
          count: 1,
          next: null,
          previous: null,
          results: [ligne({ type_examen: 'enfant', examen_id: 9 })],
        }),
      ),
    );

    rendre();

    expect(
      await screen.findByRole('link', { name: 'Examen EX-0012' }),
    ).toHaveAttribute('href', '/exams/child/9');
  });

  test('les onglets portent les cinq motifs et leurs effectifs', async () => {
    server.use(
      overview(),
      http.get(`${env.API_URL}/analytics/a-relire/`, () =>
        HttpResponse.json({
          count: 0,
          next: null,
          previous: null,
          results: [],
        }),
      ),
    );

    rendre();

    const filtre = await screen.findByRole('group', {
      name: 'Filtrer par motif de relecture',
    });
    const onglets = within(filtre).getAllByRole('button');
    expect(onglets).toHaveLength(6);
    // Un seul motif actif à la fois, annoncé comme bouton enfoncé.
    expect(onglets[0]).toHaveAttribute('aria-pressed', 'true');
    expect(onglets[3]).toHaveAttribute('aria-pressed', 'false');
    await waitFor(() => expect(onglets[0]).toHaveTextContent('Toutes5'));
    expect(onglets[1]).toHaveTextContent(
      'Mesures faites, sans conclusion médicale3',
    );
    expect(onglets[2]).toHaveTextContent(
      "Signalé au médecin depuis l'écran Qualité1",
    );
    expect(onglets[3]).toHaveTextContent(
      "Drapeau rouge qu'aucun médecin n'a ouvert2",
    );
    expect(onglets[4]).toHaveTextContent('Conclusion préparée, à valider4');
    expect(onglets[5]).toHaveTextContent(
      'Conclusion saisie avant la règle, à viser6',
    );
    expect(await screen.findByText('Aucun examen à relire.')).toBeVisible();
  });

  test('le motif choisi est envoyé au serveur et remonté à la page', async () => {
    const motifs: (string | null)[] = [];
    server.use(
      overview(),
      http.get(`${env.API_URL}/analytics/a-relire/`, ({ request }) => {
        motifs.push(new URL(request.url).searchParams.get('motif'));
        return HttpResponse.json({
          count: 0,
          next: null,
          previous: null,
          results: [],
        });
      }),
    );
    const onMotifChange = vi.fn();
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    rendre({ motif: 'drapeau_rouge', onMotifChange });
    await waitFor(() => expect(motifs).toContain('drapeau_rouge'));

    await user.click(
      await screen.findByRole('button', { name: /^Toutes/, pressed: false }),
    );
    expect(onMotifChange).toHaveBeenCalledWith(null);
  });

  test("un échec n'est pas présenté comme « rien à relire »", async () => {
    server.use(
      overview(),
      http.get(`${env.API_URL}/analytics/a-relire/`, () =>
        HttpResponse.json({ detail: 'boom' }, { status: 500 }),
      ),
    );

    rendre();

    expect(
      await screen.findByText('Impossible de charger la liste'),
    ).toBeVisible();
    expect(
      screen.queryByText('Aucun examen à relire.'),
    ).not.toBeInTheDocument();
  });
});

describe('Compteur « À relire » du tableau de bord', () => {
  test('affiche le total et un lien par motif', async () => {
    server.use(overview());

    rtlRender(
      <QueryClientProvider client={client()}>
        <CompteurARelire />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByText(
        (_, el) =>
          el?.tagName === 'P' && el.textContent === '5 examens à relire',
      ),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: /Drapeau rouge.*2/ }),
    ).toHaveAttribute('href', '/a-relire?motif=drapeau_rouge');
  });

  test("n'affiche rien quand la vue d'ensemble est refusée", async () => {
    server.use(
      http.get(`${env.API_URL}/analytics/overview/`, () =>
        HttpResponse.json({ detail: 'non' }, { status: 403 }),
      ),
    );

    const { container } = rtlRender(
      <QueryClientProvider client={client()}>
        <CompteurARelire />
      </QueryClientProvider>,
    );

    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
