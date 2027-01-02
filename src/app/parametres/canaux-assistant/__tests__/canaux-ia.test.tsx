import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import {
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';

import CanauxAssistantPage from '../page';

vi.mock('@/app/_shell', () => ({
  AppShell: ({
    children,
    title,
  }: {
    children: React.ReactNode;
    title: string;
  }) => (
    <>
      <h1>{title}</h1>
      {children}
    </>
  ),
}));

const personne = vi.hoisted(() => ({ role: 'ADMIN' }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: {
      id: '1',
      name: 'Moi',
      email: 'moi@exemple.test',
      role: personne.role,
    },
  }),
}));

const liaison = (id: number, confirmed: boolean, plus = {}) => ({
  id,
  channel: 'whatsapp',
  identifier: `+22177000000${id}`,
  user_id: id + 10,
  user_email: `compte${id}@exemple.test`,
  can_chat: true,
  can_trigger_actions: false,
  conversation_id: null,
  confirmed,
  approved_by_email: null,
  created_at: '2026-10-26T11:20:00Z',
  ...plus,
});

const message = (id: number, plus = {}) => ({
  id,
  direction: 'in',
  channel: 'whatsapp',
  peer: '+221770000001',
  body: 'Combien ?',
  status: 'processed',
  error_message: '',
  created_at: '2026-10-26T09:12:00Z',
  ...plus,
});

function servir({
  liaisons = [liaison(1, true), liaison(2, false)],
  messages = [message(1)],
}: { liaisons?: unknown[]; messages?: unknown[] } = {}) {
  const envois: unknown[] = [];
  const retraits: string[] = [];
  const compte = (id: number, email: string, first_name: string) => ({
    id,
    email,
    role: 'DOCTEUR',
    user_profile: { first_name, last_name: 'Test' },
  });
  server.use(
    http.get(`${env.API_URL}/agent-channels/senders/`, () =>
      HttpResponse.json(liaisons),
    ),
    http.get(`${env.API_URL}/users/`, () =>
      HttpResponse.json({
        count: 2,
        results: [
          compte(1, 'moi@exemple.test', 'Moi'),
          compte(11, 'compte1@exemple.test', 'Awa'),
        ],
      }),
    ),
    http.get(`${env.API_URL}/agent-channels/messages/`, () =>
      HttpResponse.json({ count: messages.length, results: messages }),
    ),
    http.post(`${env.API_URL}/agent-channels/senders/`, async ({ request }) => {
      envois.push(await request.json());
      return HttpResponse.json(liaison(1, false), { status: 201 });
    }),
    http.delete(`${env.API_URL}/agent-channels/senders/:id/`, ({ params }) => {
      retraits.push(String(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return { envois, retraits };
}

const ouvrir = () =>
  rtlRender(
    <QueryWrapper>
      <CanauxAssistantPage />
    </QueryWrapper>,
  );
const bouton = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  personne.role = 'ADMIN';
});

describe('Canaux IA', () => {
  test('un canal n’est actif que par une liaison confirmée', async () => {
    servir();
    ouvrir();

    const whatsapp = await screen.findByRole('region', { name: 'WhatsApp' });
    expect(whatsapp).toHaveTextContent('Actif');
    expect(whatsapp).toHaveTextContent('1 compte relié · 1 en attente');
    expect(screen.getByRole('region', { name: 'E-mail' })).toHaveTextContent(
      'Aucun compte relié',
    );

    const [confirmee, attente] = within(
      screen.getByRole('list', { name: 'Comptes reliés' }),
    ).getAllByRole('listitem');
    await waitFor(() => expect(confirmee).toHaveTextContent('Awa Test'));
    expect(confirmee).toHaveTextContent('Active');
    expect(attente).toHaveTextContent('En attente de confirmation');
    // Compte absent de la liste des comptes actifs : son adresse le nomme.
    expect(attente).toHaveTextContent('compte2@exemple.test');
  });

  test('renvoyer le code refait la même demande, sans changer ses droits', async () => {
    const { envois } = servir({
      liaisons: [liaison(2, false, { can_trigger_actions: true })],
    });
    ouvrir();

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Renvoyer le code à compte2@exemple.test',
      }),
    );

    await waitFor(() =>
      expect(envois).toEqual([
        {
          channel: 'whatsapp',
          identifier: '+221770000002',
          user_id: 12,
          can_chat: true,
          can_trigger_actions: true,
        },
      ]),
    );
  });

  test('retirer un accès se confirme sur la ligne', async () => {
    const { retraits } = servir({ liaisons: [liaison(2, false)] });
    ouvrir();
    const retirer = "Retirer l'accès de compte2@exemple.test";

    await userEvent.click(await screen.findByRole('button', { name: retirer }));
    await userEvent.click(bouton('Non, garder'));
    expect(retraits).toHaveLength(0);

    await userEvent.click(bouton(retirer));
    await userEvent.click(bouton('Retirer'));
    await waitFor(() => expect(retraits).toEqual(['2']));
  });

  test('relier : rien de choisi d’avance, chaque champ dit ce qui manque', async () => {
    const { envois } = servir();
    ouvrir();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Relier un canal' }),
    );

    await userEvent.click(bouton('Envoyer le code au titulaire'));
    expect(
      await screen.findByText('Choisissez le compte.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Choisissez le canal.')).toBeInTheDocument();
    expect(screen.getByText('Écrivez le numéro.')).toBeInTheDocument();

    await screen.findByRole('option', { name: 'Awa Test' });
    await userEvent.selectOptions(screen.getByLabelText('Compte'), 'Awa Test');
    await userEvent.selectOptions(screen.getByLabelText('Canal'), 'WhatsApp');
    await userEvent.type(
      screen.getByLabelText('Numéro WhatsApp'),
      '77 000 00 01',
    );
    await userEvent.click(bouton('Envoyer le code au titulaire'));

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(envois).toEqual([
      { channel: 'whatsapp', identifier: '+221770000001', user_id: 11 },
    ]);
  });

  test('on ne relie pas son propre compte', async () => {
    const { envois } = servir();
    ouvrir();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Relier un canal' }),
    );
    await screen.findByRole('option', { name: 'Moi Test (vous)' });

    await userEvent.selectOptions(
      screen.getByLabelText('Compte'),
      'Moi Test (vous)',
    );
    await userEvent.selectOptions(screen.getByLabelText('Canal'), 'E-mail');
    await userEvent.type(
      screen.getByLabelText('Adresse e-mail'),
      'moi@exemple.test',
    );
    await userEvent.click(bouton('Envoyer le code au titulaire'));

    expect(
      await screen.findByText(/ne relie jamais un numéro à son propre compte/),
    ).toBeInTheDocument();
    expect(envois).toHaveLength(0);
  });

  test('messages : qui, et « Remis » seulement si c’est confirmé', async () => {
    servir({
      messages: [
        message(1),
        message(2, { direction: 'out', status: 'queued', body: 'Réponse A' }),
        message(3, {
          direction: 'out',
          status: 'delivered',
          body: 'Réponse B',
        }),
        message(4, {
          direction: 'out',
          status: 'failed',
          peer: '+221779999999',
          body: 'Réponse C',
        }),
      ],
    });
    ouvrir();
    await userEvent.click(await screen.findByRole('tab', { name: 'Messages' }));

    const lignes = within(
      await screen.findByRole('list', { name: 'Messages' }),
    ).getAllByRole('listitem');
    await waitFor(() => expect(lignes[0]).toHaveTextContent('Awa Test'));
    expect(lignes[1]).toHaveTextContent('Accepté');
    expect(lignes[2]).toHaveTextContent('Remis');
    expect(lignes[3]).toHaveTextContent('+221779999999');
    expect(lignes[3]).toHaveTextContent('Non remis');
  });

  test('au-delà de 200 messages : on avance par tranches de 50', async () => {
    servir();
    const TOTAL = 260;
    server.use(
      http.get(`${env.API_URL}/agent-channels/messages/`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        const limit = Number(params.get('limit'));
        const offset = Number(params.get('offset') ?? 0);
        if (limit > 200) return new HttpResponse(null, { status: 400 });
        return HttpResponse.json({
          count: TOTAL,
          results: Array.from(
            { length: Math.min(limit, TOTAL - offset) },
            // Un message arrivé entre-temps décale la tranche d'une ligne.
            (_, i) => message(1000 - offset - i + (offset > 0 ? 1 : 0)),
          ),
        });
      }),
    );
    ouvrir();
    await userEvent.click(await screen.findByRole('tab', { name: 'Messages' }));

    const nombre = () =>
      within(screen.getByRole('list', { name: 'Messages' })).getAllByRole(
        'listitem',
      ).length;
    for (const attendu of [50, 99, 149, 199, 249]) {
      await waitFor(() => expect(nombre()).toBe(attendu));
      await userEvent.click(bouton('Afficher plus'));
    }
    await waitFor(() => expect(nombre()).toBe(259));
    expect(
      screen.queryByRole('button', { name: 'Afficher plus' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('la suite en panne : ce qui est lu reste', async () => {
    servir();
    server.use(
      http.get(`${env.API_URL}/agent-channels/messages/`, ({ request }) =>
        new URL(request.url).searchParams.get('offset') === '0'
          ? HttpResponse.json({ count: 2, results: [message(1)] })
          : new HttpResponse(null, { status: 500 }),
      ),
    );
    ouvrir();
    await userEvent.click(await screen.findByRole('tab', { name: 'Messages' }));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Afficher plus' }),
    );
    expect(
      await screen.findByText(/n'ont pas pu être mis à jour/),
    ).toBeVisible();
    expect(screen.getByText('Combien ?')).toBeVisible();
  });

  test('un échec de chargement n’est pas un journal vide', async () => {
    servir();
    server.use(
      http.get(
        `${env.API_URL}/agent-channels/messages/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    ouvrir();
    await userEvent.click(await screen.findByRole('tab', { name: 'Messages' }));

    expect(
      await screen.findByText(/Impossible de charger les messages/),
    ).toBeInTheDocument();
    expect(screen.queryByText('Aucun message.')).not.toBeInTheDocument();
  });

  test('personne de relié', async () => {
    servir({ liaisons: [] });
    ouvrir();

    expect(
      await screen.findByText(
        "Personne n'est autorisé à écrire à l'assistant.",
      ),
    ).toBeInTheDocument();
  });

  test('un médecin n’ouvre pas cet écran', async () => {
    personne.role = 'DOCTEUR';
    servir();
    ouvrir();

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Relier un canal' }),
      ).not.toBeInTheDocument(),
    );
  });
});
