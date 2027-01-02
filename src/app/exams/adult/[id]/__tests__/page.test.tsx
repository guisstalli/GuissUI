import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import {
  creerEnveloppe,
  EXAMEN_ADULTE,
  installerServeur,
  PATIENT,
} from '@/features/exams/hooks/__tests__/serveur-examen';
import { accueilDuRole } from '@/lib/authorization';
import { CAPABILITY } from '@/lib/capabilities';
import { server } from '@/testing/mocks/server';

import AdultExamPage from '../page';

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  params: new URLSearchParams(),
}));
vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '10' }),
  useRouter: () => ({ push: nav.push, replace: nav.replace, back: vi.fn() }),
  usePathname: () => '/exams/adult/10',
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
  DATA_ENTRY: [PATIENTS_WRITE, EXAMS_READ, TECHNIQUE, CLINIQUE, CONCLUSION],
  TECHNICIEN: [PATIENTS_WRITE, EXAMS_READ, TECHNIQUE],
  STAFF: [PATIENTS_WRITE, EXAMS_READ],
};

function ouvrir({
  role = 'DOCTEUR',
  url = '',
  examen = EXAMEN_ADULTE,
  conducteur = false,
}: {
  role?: keyof typeof ROLES;
  url?: string;
  examen?: Record<string, unknown>;
  conducteur?: boolean;
} = {}) {
  personne.role = role;
  nav.params = new URLSearchParams(url);
  const serveur = installerServeur({
    type: 'adultes',
    examen: {
      site: { id: 1, libelle: 'Thiès' },
      ...examen,
      patient: {
        ...PATIENT,
        has_driver: conducteur,
        driver_id: conducteur ? 4 : null,
      },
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
  render(<AdultExamPage />, { wrapper: creerEnveloppe().wrapper });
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

describe('étapes et droits', () => {
  it('le médecin commence par les antécédents', async () => {
    ouvrir({ conducteur: true });
    expect(await noms()).toEqual([
      'AntécédentsEn cours',
      'ConduiteÀ faire',
      'TechniqueFaite',
      // Un conducteur a aussi le champ visuel, déjà enregistré ici.
      'CliniqueFaite',
      'ConclusionFaite',
    ]);
    expect(
      await screen.findByRole('radiogroup', {
        name: 'Le patient a-t-il des antécédents médicaux ?',
      }),
    ).toBeVisible();
  });

  it('le technicien saisit les mesures, lit la clinique, et la conclusion est réservée', async () => {
    const serveur = ouvrir({
      role: 'TECHNICIEN',
      url: 'section=technical&sub=tension',
    });
    expect(await noms()).toEqual([
      'TechniqueFaite',
      'CliniqueLecture seule',
      'ConclusionRéservée',
    ]);
    expect(
      screen.getByRole('link', { name: 'Retour à ma journée' }),
    ).toHaveAttribute('href', '/ma-journee');

    // Il finit sur la tension.
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Enregistrer et patient suivant',
      }),
    );
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith(accueilDuRole('TECHNICIEN').href),
    );
    expect(serveur.envois).toHaveLength(0);

    await userEvent.click((await etapes())[1]);
    expect(
      await screen.findByText('Lecture seule', {
        selector: '[data-slot=badge]',
      }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Enregistrer/ }),
    ).not.toBeInTheDocument();

    await userEvent.click((await etapes())[2]);
    expect(
      await screen.findByText(/Conclusion réservée au médecin/),
    ).toBeVisible();
    expect(screen.queryByText('RAS')).not.toBeInTheDocument();
  });

  it('l’accueil ne voit ni mesures ni clinique ; la conclusion est réservée', async () => {
    ouvrir({ role: 'STAFF', url: 'section=conclusion' });
    expect(await noms()).toEqual(['AntécédentsÀ faire', 'ConclusionRéservée']);
    expect(
      await screen.findByText(/Conclusion réservée au médecin/),
    ).toBeVisible();
    expect(screen.queryByText('RAS')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Terminer|Enregistrer/ }),
    ).not.toBeInTheDocument();
  });

  it('l’accueil ouvre les commentaires sans le volet médical', async () => {
    ouvrir({ role: 'STAFF', url: 'section=clinical&sub=comments' });
    const onglets = await screen.findAllByRole('tab');
    expect(onglets.map((o) => o.textContent)).toEqual(['Commentaires']);
  });

  it('un droit qui ne se vérifie pas ne montre aucune étape', async () => {
    ouvrir();
    server.use(
      http.get('*/users/me/capabilities/', () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    expect(
      await screen.findByText('Impossible de vérifier vos droits'),
    ).toBeVisible();
    expect(
      screen.queryByRole('navigation', { name: "Étapes de l'examen" }),
    ).not.toBeInTheDocument();
  });
});

describe('fichiers joints et commentaires', () => {
  it('un fichier choisi et pas joint empêche de continuer', async () => {
    server.use(http.get('*/attachments/', () => HttpResponse.json([])));
    ouvrir({ url: 'section=clinical&sub=attachments' });
    await userEvent.upload(
      await screen.findByLabelText(/Déposez un fichier ici/),
      new File(['x'], 'oct.pdf', { type: 'application/pdf' }),
    );
    const continuer = () =>
      userEvent.click(
        screen.getByRole('button', { name: 'Enregistrer et continuer' }),
      );
    await continuer();
    expect(
      screen.getByText('Joignez le fichier choisi, ou annulez-le.'),
    ).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    await continuer();
    await waitFor(() =>
      expect(
        screen.queryByRole('tab', { name: 'Fichiers joints' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('on commente encore un examen terminé', async () => {
    ouvrir({
      url: 'section=clinical&sub=comments',
      examen: { ...EXAMEN_ADULTE, is_completed: true },
    });
    expect(
      await screen.findByRole('textbox', { name: 'Nouveau commentaire' }),
    ).toBeEnabled();
    await userEvent.click(
      screen.getByRole('button', { name: 'Aller à la conclusion' }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('textbox', { name: 'Nouveau commentaire' }),
      ).not.toBeInTheDocument(),
    );
  });
});

describe('enregistrer et continuer', () => {
  it('sans changement, mène à l’écran suivant sans rien envoyer', async () => {
    const serveur = ouvrir({ url: 'section=technical&sub=acuity' });
    const onglet = (nom: RegExp) => screen.findByRole('tab', { name: nom });
    expect(await onglet(/Acuité visuelle/)).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const continuer = () =>
      userEvent.click(
        screen.getByRole('button', { name: 'Enregistrer et continuer' }),
      );
    await continuer();
    await waitFor(async () =>
      expect(await onglet(/Réfraction/)).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    );
    await continuer();
    await waitFor(async () =>
      expect(await onglet(/Tension oculaire/)).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    );
    await continuer();
    await waitFor(async () =>
      expect(await onglet(/Plaintes/)).toHaveAttribute('aria-selected', 'true'),
    );
    expect(serveur.envois).toHaveLength(0);
  });
});

it('examen terminé : les onglets s’ouvrent, rien ne se modifie, et on sait où rouvrir', async () => {
  ouvrir({
    url: 'section=technical&sub=acuity',
    examen: { ...EXAMEN_ADULTE, is_completed: true },
  });
  expect(
    await screen.findByText(/rouvrez-le depuis l’étape Conclusion/),
  ).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Réfraction' }));
  expect(screen.getByRole('tab', { name: /Réfraction/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(
    screen.queryByRole('button', { name: /Enregistrer/ }),
  ).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /Conclusion/ }));
  expect(
    await screen.findByRole('button', { name: "Rouvrir l'examen" }),
  ).toBeEnabled();
});
