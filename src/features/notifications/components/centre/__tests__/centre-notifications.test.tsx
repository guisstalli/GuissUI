import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { mockAAppeler } from '@/testing/mocks/handlers/centre-notifications';
import { mockNotifications } from '@/testing/mocks/handlers/notifications';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent, within } from '@/testing/test-utils';

import { CentreNotifications } from '../centre-notifications';

const url = (chemin: string) => `${env.API_URL}/notifications/${chemin}`;
const enPanne = () => new HttpResponse(null, { status: 500 });

const afficher = (
  props: Partial<React.ComponentProps<typeof CentreNotifications>> = {},
) =>
  rtlRender(
    <QueryWrapper>
      <CentreNotifications peutAppeler {...props} />
    </QueryWrapper>,
  );

const ligne = (nom: string) => screen.findByRole('listitem', { name: nom });

describe('vues et permission', () => {
  test('avec la permission, « À appeler » s’ouvre en premier avec son nombre', async () => {
    afficher();

    await ligne('Awa E.');

    expect(screen.getByRole('tab', { name: /à appeler\s*3/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Envois' })).toBeInTheDocument();
  });

  test('sans la permission, seule « Pour moi » existe et rien d’autre n’est demandé', async () => {
    const appels = vi.fn();
    server.use(
      http.get(url('a-appeler/'), () => {
        appels();
        return enPanne();
      }),
    );
    afficher({ peutAppeler: false, vueInitiale: 'a-appeler' });

    await screen.findByText('Nouveau rendez-vous');

    expect(screen.getAllByRole('tab')).toHaveLength(1);
    expect(appels).not.toHaveBeenCalled();
  });

  test('changer de vue est signalé à la page', async () => {
    const onVue = vi.fn();
    afficher({ onVue });

    await userEvent.click(screen.getByRole('tab', { name: 'Envois' }));

    expect(onVue).toHaveBeenCalledWith('envois');
    await screen.findByText('Rappel la veille', { selector: 'p' });
  });
});

describe('À appeler', () => {
  test('montre qui, quoi dire, la raison et un numéro cliquable', async () => {
    afficher();

    const awa = within(await ligne('Awa E.'));

    expect(awa.getByRole('link')).toHaveAttribute('href', 'tel:+221770000001');
    expect(awa.getByText('Ne pas venir samedi 6 février.')).toBeInTheDocument();
    expect(awa.getByText('Pas de WhatsApp')).toBeInTheDocument();
    const ibrahima = within(await ligne('Ibrahima E.'));
    expect(ibrahima.getByText('Aucun numéro')).toBeInTheDocument();
    expect(ibrahima.queryByRole('link')).not.toBeInTheDocument();
  });

  test('« Prévenu » baisse le compte, « Annuler » remet la personne à sa place', async () => {
    const recus: unknown[] = [];
    server.use(
      http.post(url('a-appeler/:id/'), async ({ request }) => {
        const corps = (await request.json()) as { resultat: string };
        recus.push(corps);
        return HttpResponse.json({ ...mockAAppeler[0], ...corps });
      }),
    );
    afficher();
    await ligne('Awa E.');

    await userEvent.click(
      screen.getByRole('button', { name: 'Prévenu : Awa E.' }),
    );

    await screen.findByRole('heading', { name: '2 personnes à appeler' });
    const awa = await ligne('Awa E.');
    expect(within(awa).getByRole('status')).toHaveTextContent('Prévenu');

    await userEvent.click(
      screen.getByRole('button', { name: 'Annuler : Awa E.' }),
    );

    await screen.findByRole('heading', { name: '3 personnes à appeler' });
    expect(recus).toEqual([{ resultat: 'prevenu' }, { resultat: '' }]);
    const noms = screen
      .getAllByRole('listitem')
      .map((li) => li.getAttribute('aria-label'));
    expect(noms).toEqual(['Awa E.', 'Modou E.', 'Ibrahima E.']);
  });

  test('« Pas de réponse » garde la personne dans la liste', async () => {
    afficher();
    await ligne('Modou E.');

    await userEvent.click(
      screen.getByRole('button', { name: 'Pas de réponse : Modou E.' }),
    );

    await screen.findByText('Pas de réponse, à rappeler');
    expect(
      screen.getByRole('heading', { name: '3 personnes à appeler' }),
    ).toBeInTheDocument();
  });

  test('un enregistrement refusé se dit et la ligne ne change pas', async () => {
    server.use(http.post(url('a-appeler/:id/'), enPanne));
    afficher();
    await ligne('Awa E.');

    await userEvent.click(
      screen.getByRole('button', { name: 'Prévenu : Awa E.' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ce n’est pas enregistré. Réessayez.',
    );
    expect(
      screen.getByRole('button', { name: 'Prévenu : Awa E.' }),
    ).toBeEnabled();
  });

  test('imprime une feuille avec les personnes restantes', async () => {
    const print = vi.fn();
    vi.stubGlobal('print', print);
    afficher();
    await ligne('Awa E.');

    await userEvent.click(
      screen.getByRole('button', { name: 'Imprimer la liste' }),
    );

    expect(print).toHaveBeenCalledOnce();
    expect(screen.getByTestId('feuille-a-appeler')).toHaveTextContent(
      /Modou E\..*\+221 77 000 00 02/,
    );
  });

  test('liste vide : le dit, sans bouton d’impression', async () => {
    server.use(
      http.get(url('a-appeler/'), () =>
        HttpResponse.json({ count: 0, results: [] }),
      ),
    );
    afficher();

    await screen.findByRole('heading', { name: 'Tout le monde est prévenu' });
    expect(
      screen.queryByRole('button', { name: 'Imprimer la liste' }),
    ).not.toBeInTheDocument();
  });

  test('un échec n’affiche ni zéro ni « tout le monde est prévenu », et se réessaie', async () => {
    server.use(http.get(url('a-appeler/'), enPanne, { once: true }));
    afficher();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'n’a pas pu être chargée',
    );
    expect(
      screen.queryByText('Tout le monde est prévenu'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'À appeler' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await ligne('Awa E.');
  });

  test('dit combien de personnes dépassent la liste affichée', async () => {
    server.use(
      http.get(url('a-appeler/'), () =>
        HttpResponse.json({ count: 5, results: mockAAppeler }),
      ),
    );
    afficher();

    await screen.findByText(/Encore 2 à afficher/);
  });
});

describe('Pour moi', () => {
  beforeEach(() => {
    server.use(
      http.get(url(''), ({ request }) => {
        const nonLues =
          new URL(request.url).searchParams.get('is_read') === 'false';
        const results = mockNotifications.filter((n) => !nonLues || !n.is_read);
        return HttpResponse.json({
          count: 45,
          next: null,
          previous: null,
          results,
        });
      }),
    );
  });

  test('sépare les lues des non lues', async () => {
    afficher({ vueInitiale: 'pour-moi' });
    await ligne('Message lu');

    await userEvent.click(screen.getByRole('button', { name: 'Non lues' }));

    await vi.waitFor(() =>
      expect(screen.queryByText('Message lu')).not.toBeInTheDocument(),
    );
    await ligne('Nouveau rendez-vous');
  });

  test('marque une notification, puis toutes, comme lues', async () => {
    const recus: string[] = [];
    server.use(
      http.post(url(':id/read/'), ({ params }) => {
        recus.push(String(params.id));
        return HttpResponse.json({ detail: 'ok' });
      }),
      http.post(url('read-all/'), () => {
        recus.push('toutes');
        return HttpResponse.json({ detail: 'ok', count: 2 });
      }),
    );
    afficher({ vueInitiale: 'pour-moi' });

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Marquer comme lue : Nouveau rendez-vous',
      }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Tout marquer comme lu' }),
    );

    await vi.waitFor(() => expect(recus).toEqual(['1', 'toutes']));
  });

  test('passe à la page suivante', async () => {
    const debuts: (string | null)[] = [];
    server.use(
      http.get(url(''), ({ request }) => {
        debuts.push(new URL(request.url).searchParams.get('offset'));
        return HttpResponse.json({
          count: 45,
          next: null,
          previous: null,
          results: mockNotifications,
        });
      }),
    );
    afficher({ vueInitiale: 'pour-moi' });
    await ligne('Message lu');

    await userEvent.click(screen.getByRole('link', { name: '2' }));

    await vi.waitFor(() => expect(debuts).toEqual(['0', '20']));
  });

  test('vide et échec ne se confondent pas', async () => {
    server.use(http.get(url(''), enPanne, { once: true }));
    afficher({ vueInitiale: 'pour-moi' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Vos notifications n’ont pas pu être chargées.',
    );

    server.use(
      http.get(url(''), () =>
        HttpResponse.json({
          count: 0,
          next: null,
          previous: null,
          results: [],
        }),
      ),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await screen.findByText('Vous n’avez pas encore de notification.');
  });
});

describe('Envois', () => {
  test('liste les envois et rappelle ce qui n’est pas gardé', async () => {
    afficher({ vueInitiale: 'envois' });

    await screen.findByText('+221 77 *** ** 02');

    expect(
      screen.getByText('Refusé', { selector: 'span' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Ni le texte du message, ni le motif/),
    ).toBeInTheDocument();
  });

  test('filtre par type et par statut', async () => {
    afficher({ vueInitiale: 'envois' });
    await screen.findByText('+221 77 *** ** 02');

    await userEvent.selectOptions(screen.getByLabelText('Statut'), 'envoye');

    await vi.waitFor(() =>
      expect(screen.queryByText('+221 77 *** ** 02')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('f***@exemple.sn')).toBeInTheDocument();

    await userEvent.selectOptions(
      screen.getByLabelText('Type'),
      'rdv_rappel_veille',
    );

    await screen.findByText('Aucun envoi ne correspond à ces filtres.');
  });

  test('un échec se dit et se réessaie', async () => {
    server.use(http.get(url('envois/'), enPanne, { once: true }));
    afficher({ vueInitiale: 'envois' });

    await screen.findByText('Les envois n’ont pas pu être chargés.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await screen.findByText('f***@exemple.sn');
  });
});

describe('Pour moi, au-delà d’une page', () => {
  test('revient à la dernière page quand la page ouverte se vide', async () => {
    let nonLues = Array.from({ length: 21 }, (_, rang) => ({
      ...mockNotifications[0],
      id: rang + 1,
      title: `Message ${rang + 1}`,
      is_read: false,
    }));
    server.use(
      http.get(url(''), ({ request }) => {
        const debut = Number(new URL(request.url).searchParams.get('offset'));
        return HttpResponse.json({
          count: nonLues.length,
          next: null,
          previous: null,
          results: nonLues.slice(debut, debut + 20),
        });
      }),
      http.all(url(':id/read/'), ({ params }) => {
        nonLues = nonLues.filter((n) => n.id !== Number(params.id));
        return HttpResponse.json({});
      }),
    );
    afficher({ peutAppeler: false });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Non lues' }),
    );
    await ligne('Message 1');
    await userEvent.click(screen.getByLabelText('Page suivante'));
    await ligne('Message 21');

    await userEvent.click(
      screen.getByRole('button', { name: 'Marquer comme lue : Message 21' }),
    );

    expect(await ligne('Message 20')).toBeVisible();
    expect(screen.queryByText('Vous avez tout lu.')).not.toBeInTheDocument();
  });
});
