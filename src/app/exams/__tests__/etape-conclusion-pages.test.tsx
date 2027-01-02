import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import {
  creerEnveloppe,
  EXAMEN_ADULTE,
  EXAMEN_ENFANT,
  installerServeur,
} from '@/features/exams/hooks/__tests__/serveur-examen';
import { server } from '@/testing/mocks/server';

import AdultExamPage from '../adult/[id]/page';
import ChildExamPage from '../child/[id]/page';

const contexte = vi.hoisted(() => ({
  role: 'DOCTEUR',
  // Le même objet d'un rendu à l'autre, comme Next : sinon l'étape se remet.
  recherche: new URLSearchParams(),
  push: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '10' }),
  useRouter: () => ({ push: contexte.push, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/exams/adult/10',
  useSearchParams: () => contexte.recherche,
}));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: { id: '7', name: 'Awa Sarr', role: contexte.role },
  }),
}));
// Le cadre de l'application et les blocs d'autres modules ont leurs tests.
const Rien = vi.hoisted(() => () => null);
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }));
vi.mock('@/components/layouts/sidebar', () => ({ AppSidebar: Rien }));
vi.mock('@/components/layouts/header', () => ({ Header: Rien }));
vi.mock('@/features/exams/components/comment-thread', () => ({
  CommentThread: Rien,
}));

const DROITS: Record<string, string[]> = {
  DOCTEUR: [
    'exams.technical.write',
    'exams.clinical.write',
    'exams.conclusion.write',
    'patients.egress',
  ],
  TECHNICIEN: ['exams.technical.write'],
  STAFF: [],
};

function ouvrir(
  type: 'adultes' | 'enfants',
  { role = 'DOCTEUR', section = 'conclusion', examen = {} } = {},
) {
  contexte.role = role;
  contexte.recherche = new URLSearchParams(`section=${section}`);
  const base = type === 'adultes' ? EXAMEN_ADULTE : EXAMEN_ENFANT;
  const serveur = installerServeur({
    type,
    examen: { ...base, id: 10, ...examen },
  });
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({ capabilities: DROITS[role], is_superuser: false }),
    ),
    http.get(`${env.API_URL}/analytics/rappels/:type/:id/`, () =>
      HttpResponse.json({ rappels: [] }),
    ),
    http.get(`${env.API_URL}/analytics/a-relire/`, () =>
      HttpResponse.json({ count: 0, results: [] }),
    ),
    http.get(`${env.API_URL}/depistage/examens/:type/:id/ordonnances/`, () =>
      HttpResponse.json([]),
    ),
  );
  const { wrapper } = creerEnveloppe();
  render(type === 'adultes' ? <AdultExamPage /> : <ChildExamPage />, {
    wrapper,
  });
  return serveur;
}

const bouton = (name: string) => screen.findByRole('button', { name });

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe.each(['adultes', 'enfants'] as const)('examen des %s', (type) => {
  test('le médecin conclut et termine d’un geste, sans changer de page', async () => {
    const serveur = ouvrir(type);
    await userEvent.type(
      await screen.findByLabelText('Conduite à tenir'),
      'Contrôle',
    );
    await userEvent.click(await bouton("Terminer l'examen"));

    expect(await bouton("Rouvrir l'examen")).toBeEnabled();
    expect(serveur.envois.map((e) => e.chemin.split('/').at(-2))).toEqual([
      type === 'adultes' ? 'add-clinical' : 'clinical',
      'complete',
    ]);
    expect(contexte.push).not.toHaveBeenCalled();
  });

  test('une prescription corrigée après l’ouverture des lunettes part corrigée', async () => {
    const refraction = {
      correction_prescrite: true,
      od_s_avec_correction_prescrite: '-1.500',
      od_c_avec_correction_prescrite: '0.000',
    };
    ouvrir(type, {
      examen: {
        is_completed: false,
        ...(type === 'adultes'
          ? {
              technical_examen: {
                ...EXAMEN_ADULTE.technical_examen,
                refraction,
              },
            }
          : { refraction }),
      },
    });
    const ordonnances: unknown[] = [];
    server.use(
      http.post(
        `${env.API_URL}/depistage/examens/${type}/:id/ordonnance/`,
        async ({ request }) => {
          ordonnances.push(await request.json());
          return new HttpResponse('%PDF', {
            headers: { 'Content-Type': 'application/pdf' },
          });
        },
      ),
    );
    const etape = async (nom: RegExp) =>
      userEvent.click(
        within(
          await screen.findByRole('navigation', { name: /étapes/i }),
        ).getByRole('button', { name: nom }),
      );
    await userEvent.click(await bouton('Ajouter une ordonnance'));
    await userEvent.click(await bouton('Ajouter la correction prescrite'));
    expect(await screen.findByLabelText('Sphère, œil droit')).toHaveValue(-1.5);

    await etape(/Technique/);
    await userEvent.click(await screen.findByRole('tab', { name: /^Réfr/ }));
    const sphere = await screen.findByRole('textbox', {
      name: 'Œil droit (OD), sphère prescrite',
    });
    await userEvent.clear(sphere);
    await userEvent.type(sphere, '-3');
    await userEvent.click(await bouton('Enregistrer et continuer'));
    await screen.findByRole('tab', { name: /^Tension/, selected: true });

    await etape(/Conclusion/);
    await waitFor(() =>
      expect(screen.getByLabelText('Sphère, œil droit')).toHaveValue(-3),
    );
    await userEvent.click(await bouton("Terminer l'examen"));
    await waitFor(() => expect(ordonnances).toHaveLength(1));
    expect(ordonnances[0]).toMatchObject({
      prescription_data: {
        correction_optique: { od: { sphere: -3, cylindre: 0 } },
      },
    });
  });

  test('un examen terminé se rouvre depuis la conclusion', async () => {
    let rouvert = false;
    ouvrir(type, { examen: { is_completed: true } });
    server.use(
      http.post(
        `${env.API_URL}/depistage/examens/${type}/:id/uncomplete/`,
        () => {
          rouvert = true;
          return HttpResponse.json({});
        },
      ),
    );
    const rouvrir = await bouton("Rouvrir l'examen");
    expect(rouvrir).toBeEnabled();
    await userEvent.click(rouvrir);
    await waitFor(() => expect(rouvert).toBe(true));
  });

  test('le panneau de gauche ne porte plus d’action', async () => {
    ouvrir(type, { examen: { is_completed: true }, section: 'technical' });
    await screen.findByText(/Examen terminé, en lecture seule/);
    expect(
      screen.queryByRole('button', {
        name: /finaliser|rouvrir|dossier|conclusion pdf|partager|rédiger/i,
      }),
    ).not.toBeInTheDocument();
  });

  test('l’accueil ne termine ni ne rouvre', async () => {
    ouvrir(type, { role: 'STAFF' });
    expect(
      await screen.findByText(/Conclusion réservée au médecin/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /terminer|rouvrir/i }),
    ).not.toBeInTheDocument();
  });
});

describe('examen de l’enfant', () => {
  test('la conclusion est là sans volet clinique enregistré', async () => {
    ouvrir('enfants', {
      examen: { simplified_clinical_exam: false, clinical_examen: null },
    });
    const etapes = await screen.findByRole('navigation', {
      name: "Étapes de l'examen",
    });
    expect(
      within(etapes).getByRole('button', { name: /Conclusion/ }),
    ).toBeInTheDocument();
    expect(await bouton("Terminer l'examen")).toBeEnabled();
  });

  test('le technicien enregistre la clinique, puis passe au patient suivant', async () => {
    const serveur = ouvrir('enfants', {
      role: 'TECHNICIEN',
      section: 'clinical',
    });
    await userEvent.click(await screen.findByRole('radio', { name: 'Réussi' }));
    await userEvent.click(await bouton('Enregistrer et patient suivant'));
    await waitFor(() => expect(contexte.push).toHaveBeenCalled());
    expect(serveur.envois).toHaveLength(1);
    expect(serveur.envois[0].corps).toMatchObject({
      vision_binoculaire: { stereoscopie_lang_ii: 'reussi' },
    });
  });

  test('l’accueil n’ouvre pas les mesures, même par l’adresse', async () => {
    ouvrir('enfants', { role: 'STAFF', section: 'clinical' });
    expect(
      await screen.findByText(/Conclusion réservée au médecin/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('radio', { name: 'Réussi' }),
    ).not.toBeInTheDocument();
  });
});
