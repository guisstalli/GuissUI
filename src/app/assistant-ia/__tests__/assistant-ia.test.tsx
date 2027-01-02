import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { usePerimetreCarnet } from '@/features/ai-reports/stores/perimetre-store';
import { PERIMETRE_ENTIER } from '@/features/ai-reports/utils/perimetre';
import {
  aiReportsHandlers,
  mockChatResponse,
} from '@/testing/mocks/handlers/ai-reports';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent, waitFor } from '@/testing/test-utils';
import { aujourdhui, plusJours } from '@/utils/dates-fr';

import ConversationPage from '../[conversationId]/page';
import AssistantIaLayout from '../layout';
import AssistantIaPage from '../page';

const remplacer = vi.hoisted(() => vi.fn());
const adresse = vi.hoisted(() => ({ conversationId: undefined as unknown }));
vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation',
  )),
  useRouter: () => ({ push: vi.fn(), replace: remplacer }),
  usePathname: () => '/assistant-ia',
  useParams: () => ({ conversationId: adresse.conversationId }),
}));

vi.mock('next-auth/react', async () => ({
  ...(await vi.importActual<typeof import('next-auth/react')>(
    'next-auth/react',
  )),
  getSession: vi.fn().mockResolvedValue(null),
}));

vi.mock('@/app/_shell', () => ({
  AppShell: ({
    children,
    title,
    info,
    headerActions,
  }: {
    children: React.ReactNode;
    title: string;
    info?: string;
    headerActions?: React.ReactNode;
  }) => (
    <>
      <h1>{title}</h1>
      <p>{info}</p>
      {headerActions}
      {children}
    </>
  ),
}));

const personne = vi.hoisted(() => ({ role: 'DOCTEUR' }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { id: 1, name: 'Test', role: personne.role } }),
}));

const DROITS: Record<string, string[]> = {
  DOCTEUR: ['ai.chat.access', 'analytics.read', 'ai.reports.view'],
  STAFF: ['ai.chat.access'],
  TECHNICIEN: [],
};

type Envoi = {
  question: string;
  filters: Record<string, unknown>;
  conversation_id?: number;
};

/** Renvoie la liste des questions reçues par le serveur, dans l'ordre. */
function servir(role: string) {
  personne.role = role;
  const envois: Envoi[] = [];
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({ capabilities: DROITS[role], is_superuser: false }),
    ),
    http.get(`${env.API_URL}/depistage/sites/active/`, () =>
      HttpResponse.json({
        count: 1,
        next: null,
        previous: null,
        results: [{ id: 9, libelle: 'Site A', code: 'A', is_active: true }],
      }),
    ),
    http.post(`${env.API_URL}/ai-reports/chat/stream/`, async ({ request }) => {
      envois.push((await request.json()) as Envoi);
      return new HttpResponse(
        `event: done\ndata: ${JSON.stringify(mockChatResponse)}\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    }),
  );
  return envois;
}

function ouvrir(conversationId?: number | string) {
  adresse.conversationId = conversationId && String(conversationId);
  rtlRender(
    <QueryWrapper>
      <AssistantIaLayout>
        {conversationId ? <ConversationPage /> : <AssistantIaPage />}
      </AssistantIaLayout>
    </QueryWrapper>,
  );
}

const champ = () => screen.findByRole('textbox', { name: 'Votre question' });

beforeEach(() => {
  remplacer.mockClear();
  usePerimetreCarnet.setState({ perimetre: PERIMETRE_ENTIER });
  server.use(...aiReportsHandlers);
});

describe('Assistant : médecin', () => {
  test('carnet vide : questions récentes et fréquentes, périmètre entier', async () => {
    servir('DOCTEUR');
    ouvrir();

    expect(
      await screen.findByRole('link', {
        name: /Combien de patients ce mois-ci \?/,
      }),
    ).toHaveAttribute('href', '/assistant-ia/42');
    expect(
      screen.getByRole('heading', { name: 'Questions fréquentes' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Site')).toHaveDisplayValue('Tous sites');
    expect(screen.getByLabelText('Public')).toHaveDisplayValue('Tous publics');
    expect(
      screen.getByRole('link', { name: 'Nouveau carnet' }),
    ).toHaveAttribute('href', '/assistant-ia');
  });

  test('une question fréquente part telle quelle, sans filtre inventé', async () => {
    const envois = servir('DOCTEUR');
    ouvrir();

    await userEvent.click(
      await screen.findByRole('button', {
        name: "Combien d'examens ont été faits aujourd'hui ?",
      }),
    );

    await waitFor(() =>
      expect(remplacer).toHaveBeenCalledWith('/assistant-ia/42'),
    );
    expect(envois).toEqual([
      {
        question: "Combien d'examens ont été faits aujourd'hui ?",
        filters: {},
      },
    ]);
  });

  test('la question part avec le périmètre choisi', async () => {
    const envois = servir('DOCTEUR');
    ouvrir();

    await screen.findByRole('option', { name: 'Site A' });
    await userEvent.selectOptions(screen.getByLabelText('Site'), 'Site A');
    await userEvent.selectOptions(
      screen.getByLabelText('Période'),
      '7 derniers jours',
    );
    await userEvent.selectOptions(screen.getByLabelText('Public'), 'Adultes');
    // Sans question posée, changer le périmètre n'envoie rien.
    expect(envois).toHaveLength(0);

    await userEvent.type(await champ(), 'Combien ?{Enter}');

    await waitFor(() => expect(envois).toHaveLength(1));
    expect(envois[0].filters).toEqual({
      site_id: [9],
      date_start: plusJours(aujourdhui(), -6),
      date_end: aujourdhui(),
      exam_type: 'adult',
      driver_scope: 'exclude',
    });
  });

  test('changer le périmètre repose la dernière question du carnet', async () => {
    const envois = servir('DOCTEUR');
    ouvrir(42);

    expect(
      await screen.findByRole('article', {
        name: 'Combien de patients ce mois-ci ?',
      }),
    ).toBeInTheDocument();
    await userEvent.selectOptions(
      screen.getByLabelText('Public'),
      'Conducteurs',
    );

    await waitFor(() =>
      expect(
        screen.getAllByRole('article', {
          name: 'Combien de patients ce mois-ci ?',
        }),
      ).toHaveLength(2),
    );
    expect(envois).toEqual([
      {
        question: 'Combien de patients ce mois-ci ?',
        filters: { driver_scope: 'only' },
        conversation_id: 42,
      },
    ]);
    expect(remplacer).not.toHaveBeenCalled();
  });

  test('un refus du serveur est dit avec ses mots, la question reste', async () => {
    servir('DOCTEUR');
    server.use(
      http.post(`${env.API_URL}/ai-reports/chat/stream/`, () =>
        HttpResponse.json(
          { message: 'Budget de la conversation atteint.' },
          { status: 400 },
        ),
      ),
    );
    ouvrir();

    await userEvent.type(await champ(), 'Combien ?{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Budget de la conversation atteint.',
    );
    expect(
      screen.getByRole('article', { name: 'Combien ?' }),
    ).toBeInTheDocument();
  });

  test('flux coupé : la même question passe par la route sans flux', async () => {
    servir('DOCTEUR');
    server.use(
      http.post(`${env.API_URL}/ai-reports/chat/stream/`, () =>
        HttpResponse.error(),
      ),
    );
    ouvrir(42);

    await userEvent.type(await champ(), 'Et chez les femmes ?{Enter}');

    await waitFor(() =>
      expect(screen.getAllByText('55 examens')).toHaveLength(2),
    );
  });

  test('un carnet inconnu le dit et propose d’en ouvrir un', async () => {
    servir('DOCTEUR');
    ouvrir(999);

    expect(
      await screen.findByText('Carnet introuvable ou supprimé.'),
    ).toBeInTheDocument();
  });

  test('questions récentes en échec : ce n’est pas un carnet sans passé', async () => {
    servir('DOCTEUR');
    server.use(
      http.get(
        `${env.API_URL}/ai-reports/conversations/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    ouvrir();

    expect(
      await screen.findByText('Impossible de charger vos questions récentes.'),
    ).toBeInTheDocument();
  });
});

describe('Assistant : accueil', () => {
  test('pas de périmètre ni de question fréquente, et il sait pourquoi', async () => {
    const envois = servir('STAFF');
    ouvrir();

    expect(
      await screen.findByText(/ne lit pas les chiffres du dépistage/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: 'Périmètre des réponses' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Questions fréquentes' }),
    ).not.toBeInTheDocument();

    await userEvent.type(await champ(), 'Bonjour{Enter}');
    await waitFor(() => expect(envois).toHaveLength(1));
    expect(envois[0].filters).toEqual({});
  });
});

describe('Assistant : technicien', () => {
  test('sans le droit de l’assistant, aucun carnet', async () => {
    servir('TECHNICIEN');
    ouvrir();

    await waitFor(() =>
      expect(
        screen.queryByRole('textbox', { name: 'Votre question' }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.queryByText('Questions fréquentes')).not.toBeInTheDocument();
  });
});
