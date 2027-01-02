import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { mockReportDetail } from '@/testing/mocks/handlers/ai-reports';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import {
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';
import { aujourdhui } from '@/utils/dates-fr';

import RapportIaDetailPage from '../[id]/page';
import RapportsIaPage from '../page';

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

const personne = vi.hoisted(() => ({ role: 'DOCTEUR' }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { id: 1, name: 'Test', role: personne.role } }),
}));
vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation',
  )),
  useParams: () => ({ id: '1' }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const MEDECIN = [
  'ai.reports.view',
  'ai.reports.generate',
  'ai.reports.deliver',
];

const ligne = (id: number, status: string, report_type: string | null) => ({
  id,
  status,
  report_type,
  requester_email: 'medecin@exemple.test',
  verification_passed: true,
  cost_usd: '0.0100',
  created_at: '2026-10-26T11:25:00Z',
});

const RAPPORTS = [
  ligne(1, 'PENDING', 'journee_consultation'),
  ligne(2, 'DRAFT', 'single_site'),
  ligne(3, 'APPROVED', 'comparative_sites'),
  ligne(4, 'DELIVERED', null),
  ligne(5, 'FAILED', 'periodic_secaa'),
  ligne(6, 'INTERRUPTED', 'periodic_secaa'),
];

function droits(role: string, capabilities: string[]) {
  personne.role = role;
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({ capabilities, is_superuser: role === 'SUPERUSER' }),
    ),
    http.get(`${env.API_URL}/depistage/sites/active/`, () =>
      HttpResponse.json({
        count: 1,
        next: null,
        previous: null,
        results: [{ id: 9, libelle: 'Site A', code: 'A', is_active: true }],
      }),
    ),
  );
}

const servirListe = (results: unknown[]) =>
  server.use(
    http.get(`${env.API_URL}/ai-reports/`, () =>
      HttpResponse.json({
        count: results.length,
        next: null,
        previous: null,
        results,
      }),
    ),
  );

/** Sert un rapport et garde ce que l'écran envoie à chaque action. */
function servirRapport(plus: Record<string, unknown> = {}) {
  const envois: { action: string; corps: unknown }[] = [];
  let rapport = { ...mockReportDetail, requester_email: 'a@b.test', ...plus };
  const recevoir =
    (action: string, suite: Record<string, unknown>) =>
    async ({ request }: { request: Request }) => {
      envois.push({ action, corps: await request.json() });
      rapport = { ...rapport, ...suite };
      return HttpResponse.json(rapport);
    };
  const base = `${env.API_URL}/ai-reports/1`;
  server.use(
    http.get(`${base}/`, () => HttpResponse.json(rapport)),
    http.post(`${base}/approve/`, recevoir('approve', { status: 'APPROVED' })),
    http.post(
      `${base}/reject/`,
      recevoir('reject', {
        status: 'REJECTED',
        rejection_reason: 'Chiffres à revoir',
      }),
    ),
    http.post(`${base}/deliver/`, recevoir('deliver', { status: 'DELIVERED' })),
    http.patch(
      `${base}/markdown/`,
      recevoir('markdown', { markdown: 'Texte corrigé.' }),
    ),
  );
  return envois;
}

const ouvrir = (ui: React.ReactElement) =>
  rtlRender(<QueryWrapper>{ui}</QueryWrapper>);
const bouton = (name: string | RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  useNotifications.setState({ notifications: [] });
  droits('DOCTEUR', MEDECIN);
});

describe('Rapports IA : liste', () => {
  test('les tuiles comptent par groupe et filtrent', async () => {
    servirListe(RAPPORTS);
    ouvrir(<RapportsIaPage />);

    expect(
      await screen.findByRole('button', { name: /^6 Tous les rapports/ }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(bouton(/^1 À relire/)).toBeInTheDocument();
    expect(bouton(/^2 Approuvés ou diffusés/)).toBeInTheDocument();

    await userEvent.click(bouton(/^2 Rejetés ou échoués/));
    const liste = screen.getByRole('list', { name: 'Rapports' });
    expect(within(liste).getAllByRole('listitem')).toHaveLength(2);
    expect(within(liste).getByText('Interrompu')).toBeInTheDocument();
    expect(screen.getByText('Filtre : rejetés ou échoués')).toBeInTheDocument();
  });

  test('un rapport sans texte n’ouvre rien, les autres mènent au détail', async () => {
    servirListe(RAPPORTS);
    ouvrir(<RapportsIaPage />);

    const liste = await screen.findByRole('list', { name: 'Rapports' });
    expect(
      within(liste)
        .getAllByRole('link')
        .map((lien) => lien.getAttribute('href')),
    ).toEqual(['/rapports-ia/2', '/rapports-ia/3', '/rapports-ia/4']);
    expect(
      within(liste).getByRole('link', {
        name: "Ouvrir le rapport « Bilan d'un site » du 26/10/2026",
      }),
    ).toBeInTheDocument();
    expect(within(liste).getByText('Autre demande')).toBeInTheDocument();
  });

  test('aucun rapport dans l’état choisi : on peut tout réafficher', async () => {
    servirListe([RAPPORTS[1]]);
    ouvrir(<RapportsIaPage />);

    await userEvent.click(
      await screen.findByRole('button', { name: /^0 Rejetés/ }),
    );
    expect(
      screen.getByText('Aucun rapport dans cet état.'),
    ).toBeInTheDocument();
    await userEvent.click(bouton('Tout afficher'));
    expect(screen.getByRole('list', { name: 'Rapports' })).toBeInTheDocument();
  });

  test('en échec, aucun zéro : les tuiles sont indisponibles', async () => {
    server.use(
      http.get(
        `${env.API_URL}/ai-reports/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    ouvrir(<RapportsIaPage />);

    expect(
      await screen.findByText('Impossible de charger les rapports.'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('indisponible')).toHaveLength(4);
    expect(screen.queryByText(/Aucun rapport/)).not.toBeInTheDocument();
  });

  test('technicien : écran refusé', async () => {
    droits('TECHNICIEN', []);
    ouvrir(<RapportsIaPage />);

    await waitFor(() =>
      expect(screen.queryByText('Tous les rapports')).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByRole('button', { name: 'Générer un rapport' }),
    ).not.toBeInTheDocument();
  });
});

describe('Générer un rapport', () => {
  function servirGeneration() {
    const envois: unknown[] = [];
    servirListe([]);
    server.use(
      http.post(`${env.API_URL}/ai-reports/generate/`, async ({ request }) => {
        envois.push(await request.json());
        return HttpResponse.json({ report_id: 99 }, { status: 202 });
      }),
    );
    return envois;
  }

  async function ouvrirDialogue() {
    ouvrir(<RapportsIaPage />);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Générer un rapport' }),
    );
    return screen.findByRole('dialog', { name: 'Générer un rapport' });
  }

  test('rien n’est choisi d’avance et le type est demandé', async () => {
    const envois = servirGeneration();
    const dialogue = await ouvrirDialogue();

    const type = within(dialogue).getByLabelText('Type de rapport');
    expect(type).toHaveDisplayValue('Choisir…');
    expect(
      within(type)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([
      'Choisir…',
      'Journée de consultation',
      'Activités de campagne (type SECAA)',
      "Bilan d'un site",
      'Comparatif des sites',
      'Autre demande',
    ]);
    await userEvent.click(bouton('Générer le rapport'));
    expect(
      await screen.findByText('Choisissez le type de rapport.'),
    ).toBeInTheDocument();
    expect(envois).toHaveLength(0);
  });

  test('bilan d’un site : le site est obligatoire et part en filtre', async () => {
    const envois = servirGeneration();
    await ouvrirDialogue();

    await userEvent.selectOptions(
      screen.getByLabelText('Type de rapport'),
      "Bilan d'un site",
    );
    await userEvent.click(bouton('Générer le rapport'));
    expect(await screen.findByText('Choisissez le site.')).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText('Site'), 'Site A');
    await userEvent.selectOptions(screen.getByLabelText('Période'), 'Ce mois');
    await userEvent.click(bouton('Générer le rapport'));

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(envois).toEqual([
      {
        report_type: 'single_site',
        filters: {
          date_start: `${aujourdhui().slice(0, 7)}-01`,
          date_end: aujourdhui(),
          site_id: [9],
        },
      },
    ]);
  });

  test('autre demande : les consignes sont obligatoires, sans type envoyé', async () => {
    const envois = servirGeneration();
    await ouvrirDialogue();

    await userEvent.selectOptions(
      screen.getByLabelText('Type de rapport'),
      'Autre demande',
    );
    await userEvent.click(bouton('Générer le rapport'));
    expect(
      await screen.findByText('Écrivez ce que le rapport doit contenir.'),
    ).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText('Consignes'),
      'Activité par site',
    );
    await userEvent.click(bouton('Générer le rapport'));
    await waitFor(() => expect(envois).toHaveLength(1));
    expect(envois[0]).toEqual({
      prompt: 'Activité par site',
      filters: { date_start: aujourdhui(), date_end: aujourdhui() },
    });
  });

  test('un refus du serveur reste dans le dialogue', async () => {
    servirGeneration();
    server.use(
      http.post(`${env.API_URL}/ai-reports/generate/`, () =>
        HttpResponse.json(
          { message: 'Budget du mois atteint.' },
          { status: 400 },
        ),
      ),
    );
    await ouvrirDialogue();
    await userEvent.selectOptions(
      screen.getByLabelText('Type de rapport'),
      'Journée de consultation',
    );
    await userEvent.click(bouton('Générer le rapport'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Budget du mois atteint.',
    );
  });
});

describe('Rapports IA : détail', () => {
  const pret = () => screen.findByText(/412 conducteurs examinés/);

  test('en-tête : titre daté, demandeur, relecture ; rien de technique', async () => {
    servirRapport({
      report_type: 'journee_consultation',
      filters: { date_start: '2026-10-26', date_end: '2026-10-26' },
    });
    ouvrir(<RapportIaDetailPage />);
    await pret();

    expect(
      screen.getByRole('heading', {
        name: 'Journée de consultation du 26/10/2026',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Demandé par a@b.test')).toBeInTheDocument();
    expect(screen.getByText('Relu par personne encore')).toBeInTheDocument();
    expect(screen.queryByText(/gemini/i)).not.toBeInTheDocument();
  });

  test('approuver', async () => {
    const envois = servirRapport();
    ouvrir(<RapportIaDetailPage />);
    await pret();

    await userEvent.click(bouton('Approuver'));

    expect(
      await screen.findByRole('button', { name: 'Diffuser' }),
    ).toBeInTheDocument();
    expect(envois).toEqual([{ action: 'approve', corps: {} }]);
  });

  test('rejeter : un motif, même court, est obligatoire', async () => {
    const envois = servirRapport();
    ouvrir(<RapportIaDetailPage />);
    await pret();

    await userEvent.click(bouton('Rejeter'));
    const volet = screen.getByRole('group', { name: 'Rejeter le rapport' });
    await userEvent.click(
      within(volet).getByRole('button', { name: 'Rejeter' }),
    );
    expect(within(volet).getByRole('alert')).toHaveTextContent(
      'Écrivez le motif du rejet.',
    );

    await userEvent.type(
      within(volet).getByLabelText('Motif du rejet'),
      'Faux',
    );
    await userEvent.click(
      within(volet).getByRole('button', { name: 'Rejeter' }),
    );
    expect(await screen.findByText('Chiffres à revoir')).toBeInTheDocument();
    expect(envois).toEqual([{ action: 'reject', corps: { reason: 'Faux' } }]);
  });

  test('modifier le texte : jamais vide, puis enregistré', async () => {
    const envois = servirRapport();
    ouvrir(<RapportIaDetailPage />);
    await pret();

    await userEvent.click(bouton('Modifier le texte'));
    expect(bouton('Approuver')).toBeDisabled();
    const zone = screen.getByLabelText('Texte du rapport');
    await userEvent.clear(zone);
    await userEvent.click(bouton('Enregistrer le texte'));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le texte ne peut pas être vide.',
    );

    await userEvent.type(zone, 'Texte corrigé.');
    await userEvent.click(bouton('Enregistrer le texte'));
    await waitFor(() =>
      expect(
        screen.queryByLabelText('Texte du rapport'),
      ).not.toBeInTheDocument(),
    );
    expect(envois).toEqual([
      { action: 'markdown', corps: { markdown: 'Texte corrigé.' } },
    ]);
  });

  test('diffuser : canaux vides au départ, numéro sénégalais complété', async () => {
    const envois = servirRapport({
      status: 'APPROVED',
      approved_by_email: 'medecin@exemple.test',
    });
    ouvrir(<RapportIaDetailPage />);
    await pret();

    await userEvent.click(bouton('Diffuser'));
    expect(screen.getByLabelText('Courriel')).not.toBeChecked();
    await userEvent.click(bouton('Envoyer'));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choisissez au moins un canal.',
    );

    await userEvent.click(screen.getByLabelText('WhatsApp'));
    const numeros = screen.getByLabelText('Numéros WhatsApp');
    await userEvent.type(numeros, '12 34');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Numéro invalide : 12 34',
    );
    await userEvent.clear(numeros);
    await userEvent.type(numeros, '77 123 45 67');
    await userEvent.click(bouton('Envoyer'));

    await waitFor(() => expect(envois).toHaveLength(1));
    expect(envois[0].corps).toEqual({
      channels: ['whatsapp'],
      recipients: { whatsapp: ['+221771234567'] },
    });
    // L'envoi se fait après la réponse : l'écran n'annonce pas l'arrivée.
    await waitFor(() =>
      expect(
        useNotifications.getState().notifications.map(({ title }) => title),
      ).toEqual(['Envoi lancé']),
    );
  });

  test('deux formats : un seul bouton, qui demande lequel', async () => {
    servirRapport({ pdf_url: 'https://exemple.test/r.pdf' });
    ouvrir(<RapportIaDetailPage />);
    await pret();

    await userEvent.click(bouton('Télécharger'));
    expect(
      await screen.findByRole('menuitem', { name: 'PDF' }),
    ).toHaveAttribute('href', 'https://exemple.test/r.pdf');
    expect(screen.getByRole('menuitem', { name: 'Word' })).toBeInTheDocument();
  });

  test('le super-utilisateur relit et diffuse comme le médecin', async () => {
    droits('SUPERUSER', []);
    servirRapport();
    ouvrir(<RapportIaDetailPage />);
    await pret();

    expect(bouton('Rejeter')).toBeVisible();
    expect(bouton('Modifier le texte')).toBeVisible();
    await userEvent.click(bouton('Approuver'));
    expect(
      await screen.findByRole('button', { name: 'Diffuser' }),
    ).toBeVisible();
  });

  test('sans le droit de relire, on lit et on télécharge seulement', async () => {
    droits('STAFF', ['ai.reports.view', 'ai.reports.generate']);
    servirRapport();
    ouvrir(<RapportIaDetailPage />);
    await pret();

    expect(
      screen.getByRole('link', { name: 'Télécharger' }),
    ).toBeInTheDocument();
    for (const action of ['Approuver', 'Rejeter', 'Modifier le texte']) {
      expect(
        screen.queryByRole('button', { name: action }),
      ).not.toBeInTheDocument();
    }
  });

  test('introuvable ou fermé : le même message', async () => {
    server.use(
      http.get(
        `${env.API_URL}/ai-reports/1/`,
        () => new HttpResponse(null, { status: 404 }),
      ),
    );
    ouvrir(<RapportIaDetailPage />);

    expect(
      await screen.findByText('Rapport introuvable, ou fermé à votre compte.'),
    ).toBeInTheDocument();
  });
});
