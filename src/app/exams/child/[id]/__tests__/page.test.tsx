import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import {
  creerEnveloppe,
  EXAMEN_ENFANT,
  installerServeur,
} from '@/features/exams/hooks/__tests__/serveur-examen';
import { CAPABILITY } from '@/lib/capabilities';
import { server } from '@/testing/mocks/server';

import ChildExamPage from '../page';

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  params: new URLSearchParams(),
}));
vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '20' }),
  useRouter: () => ({ push: nav.push, replace: nav.replace, back: vi.fn() }),
  usePathname: () => '/exams/child/20',
  useSearchParams: () => nav.params,
}));
const personne = vi.hoisted(() => ({ role: 'DOCTEUR' }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { id: '7', role: personne.role } }),
}));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }));
vi.mock('@/components/layouts/sidebar', () => ({ AppSidebar: () => null }));

const { PATIENTS_WRITE, EXAMS_READ } = CAPABILITY;
const TECHNIQUE = CAPABILITY.EXAMS_TECHNICAL_WRITE;
const CLINIQUE = CAPABILITY.EXAMS_CLINICAL_WRITE;
const CONCLUSION = CAPABILITY.EXAMS_CONCLUSION_WRITE;
const ROLES = {
  DOCTEUR: [PATIENTS_WRITE, EXAMS_READ, TECHNIQUE, CLINIQUE, CONCLUSION],
  TECHNICIEN: [PATIENTS_WRITE, EXAMS_READ, TECHNIQUE],
  STAFF: [PATIENTS_WRITE, EXAMS_READ],
};

function ouvrir({
  role = 'DOCTEUR',
  url = '',
  examen = EXAMEN_ENFANT,
}: {
  role?: keyof typeof ROLES;
  url?: string;
  examen?: Record<string, unknown>;
} = {}) {
  personne.role = role;
  nav.params = new URLSearchParams(url);
  const serveur = installerServeur({
    type: 'enfants',
    examen: {
      site: { id: 1, libelle: 'Thiès' },
      ...examen,
    },
  });
  server.use(
    http.get('*/users/me/capabilities/', () =>
      HttpResponse.json({ capabilities: ROLES[role], is_superuser: false }),
    ),
    http.get('*/depistage/patients/2/antecedent/', () =>
      HttpResponse.json({}, { status: 404 }),
    ),
    http.get('*/comments/', () => HttpResponse.json([])),
    http.get('*/ordonnances/', () => HttpResponse.json([])),
  );
  render(<ChildExamPage />, { wrapper: creerEnveloppe().wrapper });
  return serveur;
}

const etapes = async () =>
  within(
    await screen.findByRole('navigation', { name: "Étapes de l'examen" }),
  ).getAllByRole('button');
const noms = async () =>
  (await etapes()).map((e) => e.textContent?.replace(/^\d/, ''));

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.clearAllMocks();
});

it('médecin : les étapes de l’enfant, sans conduite', async () => {
  ouvrir();
  expect(await noms()).toEqual([
    'AntécédentsEn cours',
    'TechniqueFaite',
    'CliniqueEn cours',
    'ComplémentsFaite',
    'ConclusionFaite',
  ]);
  expect(screen.getByText('7 ans · garçon')).toBeVisible();
  expect(
    screen.getByRole('link', { name: 'Retour au patient' }),
  ).toHaveAttribute('href', '/patients/2');
  await userEvent.click((await etapes())[4]);
  expect(
    await screen.findByRole('button', { name: "Terminer l'examen" }),
  ).toBeVisible();
});

it('technicien : il saisit aussi la clinique de l’enfant, et la conclusion reste réservée', async () => {
  ouvrir({ role: 'TECHNICIEN', url: 'section=clinical' });
  expect(await noms()).toEqual([
    'TechniqueFaite',
    'CliniqueEn cours',
    'ComplémentsLecture seule',
    'ConclusionRéservée',
  ]);
  expect(
    await screen.findByRole('button', {
      name: 'Enregistrer et patient suivant',
    }),
  ).toBeEnabled();
  await userEvent.click((await etapes())[3]);
  expect(
    await screen.findByText(/Conclusion réservée au médecin/),
  ).toBeVisible();
  expect(screen.queryByText('RAS')).not.toBeInTheDocument();
});

it('accueil : antécédents, et conclusion réservée', async () => {
  ouvrir({ role: 'STAFF', url: 'section=conclusion' });
  expect(await noms()).toEqual(['AntécédentsÀ faire', 'ConclusionRéservée']);
  expect(
    await screen.findByText(/Conclusion réservée au médecin/),
  ).toBeVisible();
  expect(screen.queryByText('RAS')).not.toBeInTheDocument();
});

it('examen terminé : les fichiers joints se téléchargent, rien ne s’écrit', async () => {
  ouvrir({
    url: 'section=complementary',
    examen: { ...EXAMEN_ENFANT, is_completed: true },
  });
  server.use(
    http.get(
      `*/depistage/clinical-examens/${EXAMEN_ENFANT.clinical_examen.id}/attachments/`,
      () =>
        HttpResponse.json([
          {
            id: 1,
            original_filename: 'oct.pdf',
            file_url: null,
            file_type: 'application/pdf',
            file_size: 1000,
            description: 'OCT',
            is_image: false,
            is_pdf: true,
            created: '2026-10-26T10:00:00Z',
          },
        ]),
    ),
  );
  await userEvent.click(
    await screen.findByRole('tab', { name: 'Pièces jointes' }),
  );
  expect(
    await screen.findByRole('button', { name: /^Télécharger/ }),
  ).toBeEnabled();
  expect(
    screen.queryByRole('button', { name: /^Retirer/ }),
  ).not.toBeInTheDocument();
});

it('examen terminé : le technicien parcourt jusqu’à la conclusion, réservée', async () => {
  ouvrir({
    role: 'TECHNICIEN',
    url: 'section=clinical',
    examen: { ...EXAMEN_ENFANT, is_completed: true },
  });
  await userEvent.click(
    await screen.findByRole('button', { name: 'Étape suivante' }),
  );
  expect(
    await screen.findByRole('heading', { name: 'Examens complémentaires' }),
  ).toBeVisible();
  expect(nav.push).not.toHaveBeenCalled();
});
