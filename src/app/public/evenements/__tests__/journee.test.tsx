import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { EventPublic } from '@/features/events/types/schemas';
import { mockPublicEvents } from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent } from '@/testing/test-utils';

import JourneePage, { generateMetadata } from '../[slug]/page';

const AFFICHE = {
  id: 'img',
  url_1600: 'http://django:8000/api/v1/events/images/img/1600.webp',
  url_640: 'http://django:8000/api/v1/events/images/img/640.webp',
  alt: 'Une gare routière',
  credit: 'Photo : Lisa Coulaud, CC BY-SA 4.0',
  largeur: 1600,
  hauteur: 900,
};
const TITRE = 'Journée des conducteurs';
const URL_JOURNEE = `${env.API_URL}/events/public/gare/`;

function servir(champs: Partial<EventPublic> = {}) {
  server.use(
    http.get(URL_JOURNEE, () =>
      HttpResponse.json({
        ...mockPublicEvents[0],
        slug: 'gare',
        titre: TITRE,
        date_event: '2999-01-16',
        places_restantes: 42,
        capacite_max: 150,
        affiche: AFFICHE,
        ...champs,
      }),
    ),
  );
}

const enPanne = () =>
  server.use(http.get(URL_JOURNEE, () => HttpResponse.error()));

const ouvrir = () =>
  rtlRender(
    <QueryWrapper>
      <JourneePage params={{ slug: 'gare' }} />
    </QueryWrapper>,
  );

const titre = () => screen.findByRole('heading', { level: 1, name: TITRE });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('page Une journée', () => {
  test('montre l’affiche, les faits et le texte nettoyé', async () => {
    servir({
      description_html:
        '<h2>À apporter</h2><script>alert(1)</script><img src="https://x.test/a.png">',
    });
    const { container } = ouvrir();
    expect(await titre()).toBeInTheDocument();
    expect(screen.getByRole('img', { name: AFFICHE.alt })).toBeInTheDocument();
    expect(screen.getByText(AFFICHE.credit)).toBeInTheDocument();
    expect(screen.getByText('42 places')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'À apporter' }),
    ).toBeInTheDocument();
    expect(container.innerHTML).not.toContain('alert(1)');
    expect(container.innerHTML).not.toContain('x.test');
  });

  test('sans texte mis en forme, montre la description simple', async () => {
    servir({ description_html: '', description: 'Venez nombreux.' });
    ouvrir();
    expect(await screen.findByText('Venez nombreux.')).toBeInTheDocument();
  });

  test('partage par WhatsApp, imprime et ajoute à l’agenda', async () => {
    const user = userEvent.setup();
    const imprimer = vi.fn();
    vi.stubGlobal('print', imprimer);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const clic = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    servir();
    ouvrir();

    const partage = await screen.findByRole('link', {
      name: 'Partager sur WhatsApp',
    });
    const texte = new URL(partage.getAttribute('href')!).searchParams.get(
      'text',
    );
    expect(texte).toContain(TITRE);
    expect(texte).toContain(`${env.APP_URL}/public/evenements/gare`);
    await user.click(
      screen.getByRole('button', { name: 'Imprimer l’affiche' }),
    );
    expect(imprimer).toHaveBeenCalledOnce();
    await user.click(
      screen.getByRole('button', { name: 'Ajouter à mon agenda' }),
    );
    expect(clic).toHaveBeenCalledOnce();
  });

  test.each([
    [{ places_restantes: 0 }, 'Cette journée est complète.'],
    [{ date_event: '2020-01-01' }, 'Cette journée a déjà eu lieu.'],
    [{ statut: 'annule' as const }, 'Cette journée est annulée.'],
  ])('%j : dit pourquoi on ne s’inscrit plus', async (champs, phrase) => {
    servir(champs);
    ouvrir();
    expect(await screen.findByText(phrase)).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'S’inscrire' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Voir les autres dates' }),
    ).toBeInTheDocument();
  });

  test('dit quand la journée n’existe pas', async () => {
    server.use(
      http.get(URL_JOURNEE, () =>
        HttpResponse.json(
          { detail: 'Événement introuvable.' },
          { status: 404 },
        ),
      ),
    );
    ouvrir();
    expect(await screen.findByText('Journée introuvable')).toBeInTheDocument();
  });

  test('après une panne, on peut réessayer', async () => {
    const user = userEvent.setup();
    enPanne();
    ouvrir();
    const reessayer = await screen.findByRole('button', { name: 'Réessayer' });
    servir();
    await user.click(reessayer);
    expect(await titre()).toBeInTheDocument();
  });
});

describe('aperçu du lien partagé', () => {
  const apercu = () => generateMetadata({ params: { slug: 'gare' } });

  test('porte le titre, la date et une image que tout le monde peut ouvrir', async () => {
    servir();
    const { title, description, openGraph } = await apercu();
    expect(title).toBe(`${TITRE} | Guiss`);
    expect(description).toContain('16 janvier 2999');
    expect(openGraph?.images).toEqual([
      { url: `${env.API_URL}/events/images/img/1600.webp`, alt: AFFICHE.alt },
    ]);
  });

  test('sans affiche, puis sans API, la page garde un aperçu simple', async () => {
    servir({ affiche: null });
    expect((await apercu()).openGraph?.images).toEqual([]);
    enPanne();
    expect(await apercu()).toEqual({});
  });
});
