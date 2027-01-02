import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import { mockDriver1 } from '@/testing/mocks/handlers/drivers';
import {
  mockPatientFull,
  patientsHandlers,
} from '@/testing/mocks/handlers/patients';
import { sitesHandlers } from '@/testing/mocks/handlers/sites';
import { server } from '@/testing/mocks/server';
import { routeur } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import {
  fireEvent,
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';

import { NouveauPatientDialog } from '../nouveau-patient-dialog';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));

const url = (chemin: string) => `${env.API_URL}${chemin}`;
const ANNEE = new Date().getFullYear();
const annonces = vi.fn();
const onOpenChange = vi.fn();

/** Corps reçus par l'API, par route. */
let recus: Record<string, unknown[]>;
const garder = (route: string, corps: unknown) => {
  (recus[route] ??= []).push(corps);
};
const envoyes = (route: string) => recus[route] ?? [];

const poster = (route: string, chemin: string, reponse: () => Response) =>
  http.post(url(chemin), async ({ request }) => {
    garder(route, await request.json());
    return reponse();
  });
const candidats = (liste: unknown[]) =>
  poster('candidats', '/depistage/patients/candidats/', () =>
    HttpResponse.json({ candidats: liste }),
  );
const CANDIDAT = {
  id: 7,
  numero_identifiant: 'P-7',
  name: 'Awa',
  last_name: 'Essai',
  annee_naissance: 1990,
  site: 'Thiès',
  examens: 2,
  force: 'faible',
  raisons: ['nom'],
};

beforeEach(() => {
  recus = {};
  annonces.mockClear();
  onOpenChange.mockClear();
  routeur.push.mockClear();
  useNotifications.setState({ notifications: [], addNotification: annonces });
  server.use(
    candidats([]),
    poster('patient', '/depistage/patients/create/', () =>
      HttpResponse.json({ ...mockPatientFull, id: 50 }, { status: 201 }),
    ),
    poster('conducteur', '/conducteurs/create/', () =>
      HttpResponse.json(
        { ...mockDriver1, patient: { ...mockDriver1.patient, id: 60 } },
        { status: 201 },
      ),
    ),
    poster('adulte', '/depistage/examens/adultes/create/', () =>
      HttpResponse.json({ id: 900 }, { status: 201 }),
    ),
    poster('enfant', '/depistage/examens/enfants/create/', () =>
      HttpResponse.json({ id: 901 }, { status: 201 }),
    ),
    http.get(url('/conducteurs/'), () =>
      HttpResponse.json({ count: 0, next: null, previous: null, results: [] }),
    ),
    ...patientsHandlers,
    ...sitesHandlers,
  );
});

async function ouvrir(role: Role = 'DOCTEUR') {
  seConnecter(role);
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  rtlRender(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false },
          },
        })
      }
    >
      <NouveauPatientDialog open onOpenChange={onOpenChange} />
    </QueryClientProvider>,
  );
  await screen.findByRole('button', { name: /^Créer et/ });
  return user;
}

const champ = (nom: RegExp) => screen.getByRole('textbox', { name: nom });
const dater = (libelle: RegExp, valeur: string) =>
  fireEvent.change(screen.getByLabelText(libelle), {
    target: { value: valeur },
  });

async function choisirSite(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    within(screen.getByRole('group', { name: /^Site/ })).getByRole('combobox'),
  );
  await user.click(await screen.findByText('Thiès Centre'));
}

async function remplir(
  user: ReturnType<typeof userEvent.setup>,
  naissance = '1990-05-12',
) {
  await user.type(champ(/^Nom/), 'Essai');
  await user.type(champ(/^Prénom/), 'Awa');
  dater(/^Date de naissance/, naissance);
  await user.click(screen.getByRole('radio', { name: 'Femme' }));
  await choisirSite(user);
}
const creer = () => screen.getByRole('button', { name: /^Créer/ });

describe('Nouveau patient — la saisie', () => {
  test("rien n'est choisi ni rempli d'avance", async () => {
    await ouvrir();
    // Le champ ne porte que l'indicatif du pays.
    expect(champ(/^Téléphone du patient/)).toHaveValue('+221');
    expect(screen.getByLabelText(/^Date de naissance/)).toHaveValue('');
    screen
      .getAllByRole('radio')
      .forEach((radio) => expect(radio).not.toBeChecked());
    expect(
      screen.getByRole('checkbox', { name: 'Conducteur' }),
    ).not.toBeChecked();
  });

  test("dit ce qui manque et n'envoie rien", async () => {
    const user = await ouvrir();
    await user.click(creer());

    expect(await screen.findByText('Écrivez le nom.')).toBeVisible();
    expect(screen.getByText('Écrivez le prénom.')).toBeVisible();
    expect(
      screen.getByText('Écrivez une date valide (JJ/MM/AAAA).'),
    ).toBeVisible();
    expect(screen.getByText('Choisissez le sexe.')).toBeVisible();
    expect(screen.getByText(/Choisissez le site/)).toBeVisible();
    expect(envoyes('patient')).toHaveLength(0);
  });

  test('refuse une naissance après aujourd’hui', async () => {
    const user = await ouvrir();
    dater(/^Date de naissance/, `${ANNEE + 1}-01-01`);
    await user.click(creer());
    expect(
      await screen.findByText(
        "La date de naissance ne peut pas être après aujourd'hui.",
      ),
    ).toBeVisible();
  });

  test('un enfant a le téléphone de son parent, et ne peut pas être conducteur', async () => {
    await ouvrir();
    expect(
      screen.queryByRole('textbox', { name: /parent ou tuteur/ }),
    ).not.toBeInTheDocument();
    dater(/^Date de naissance/, `${ANNEE - 8}-01-01`);
    expect(champ(/parent ou tuteur/)).toBeVisible();
    expect(
      screen.queryByRole('checkbox', { name: 'Conducteur' }),
    ).not.toBeInTheDocument();
  });
});

describe('Nouveau patient — enregistrer', () => {
  test("crée la fiche ET l'examen sur le même site, puis l'ouvre", async () => {
    const user = await ouvrir();
    await remplir(user);
    await user.click(creer());

    await waitFor(() =>
      expect(routeur.push).toHaveBeenCalledWith('/exams/adult/900'),
    );
    expect(envoyes('patient')).toEqual([
      {
        last_name: 'Essai',
        name: 'Awa',
        date_de_naissance: '1990-05-12',
        sex: 'F',
        site: 2,
      },
    ]);
    expect(envoyes('adulte')).toEqual([{ patient_id: 50, site_id: 2 }]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("le type d'examen vient de la fiche créée, pas de l'écran", async () => {
    server.use(
      poster('patient', '/depistage/patients/create/', () =>
        HttpResponse.json(
          { ...mockPatientFull, id: 51, is_adult: false },
          { status: 201 },
        ),
      ),
    );
    const user = await ouvrir();
    await remplir(user, `${ANNEE - 8}-01-01`);
    await user.type(champ(/parent ou tuteur/), '771234567');
    await user.click(creer());

    await waitFor(() =>
      expect(routeur.push).toHaveBeenCalledWith('/exams/child/901'),
    );
    expect(envoyes('patient')[0]).toMatchObject({
      guardian_phone_number: '+221771234567',
    });
    expect(envoyes('adulte')).toHaveLength(0);
  });

  test("« Date inconnue » : la date est estimée depuis l'âge, et marquée telle", async () => {
    const user = await ouvrir();
    await remplir(user);
    await user.click(
      screen.getByRole('button', { name: "Date inconnue : saisir l'âge" }),
    );
    await user.type(screen.getByRole('spinbutton', { name: /^Âge/ }), '40');
    expect(
      screen.getByText(new RegExp(`née vers ${ANNEE - 40}`)),
    ).toBeVisible();
    await user.click(creer());

    await waitFor(() => expect(envoyes('patient')).toHaveLength(1));
    expect(envoyes('patient')[0]).toMatchObject({
      date_de_naissance: expect.stringContaining(`${ANNEE - 40}-`),
      date_naissance_approximative: true,
    });
  });

  test('site inconnu : la fiche seule, avec la raison, puis la fiche du patient', async () => {
    const user = await ouvrir();
    await remplir(user);
    await user.click(screen.getByRole('checkbox', { name: 'Site inconnu' }));
    await user.click(screen.getByRole('button', { name: 'Créer la fiche' }));
    expect(
      await screen.findByText('Indiquez pourquoi le site est inconnu'),
    ).toBeVisible();
    await user.type(
      screen.getByRole('textbox', { name: /pourquoi le site/i }),
      'ancienne fiche papier',
    );
    await user.click(screen.getByRole('button', { name: 'Créer la fiche' }));

    await waitFor(() =>
      expect(routeur.push).toHaveBeenCalledWith('/patients/50'),
    );
    expect(envoyes('patient')[0]).toMatchObject({
      site_inconnu_motif: 'ancienne fiche papier',
    });
    expect(envoyes('patient')[0]).not.toHaveProperty('site');
    expect(envoyes('adulte')).toHaveLength(0);
  });

  test("si l'examen échoue, la fiche créée s'ouvre et l'écran le dit", async () => {
    server.use(
      poster('adulte', '/depistage/examens/adultes/create/', () =>
        HttpResponse.json({ message: 'panne' }, { status: 503 }),
      ),
    );
    const user = await ouvrir();
    await remplir(user);
    await user.click(creer());

    await waitFor(() =>
      expect(routeur.push).toHaveBeenCalledWith('/patients/50'),
    );
    expect(annonces).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Fiche créée, examen non ouvert' }),
    );
  });

  test('un refus de l’API se lit sous son champ, et la fenêtre reste ouverte', async () => {
    server.use(
      poster('patient', '/depistage/patients/create/', () =>
        HttpResponse.json(
          {
            message: 'Invalide',
            extra: { fields: { last_name: ['Nom trop court.'] } },
          },
          { status: 400 },
        ),
      ),
    );
    const user = await ouvrir();
    await remplir(user);
    await user.click(creer());

    expect(await screen.findByText('Nom trop court.')).toBeVisible();
    expect(champ(/^Nom/)).toBeInvalid();
    expect(routeur.push).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test.each<[Role, string]>([
    ['STAFF', "Créer et ouvrir l'examen"],
    ['TECHNICIEN', "Créer et commencer l'examen"],
    ['DATA_ENTRY', "Créer et commencer l'examen"],
  ])('%s lit « %s »', async (role, libelle) => {
    await ouvrir(role);
    expect(await screen.findByRole('button', { name: libelle })).toBeVisible();
  });
});

describe('Nouveau patient — conducteur', () => {
  test('exige tout le permis, puis crée patient et permis en un envoi', async () => {
    const user = await ouvrir();
    await remplir(user);
    await user.click(screen.getByRole('checkbox', { name: 'Conducteur' }));
    await user.click(creer());
    expect(
      await screen.findByText('Écrivez le numéro de permis.'),
    ).toBeVisible();
    expect(envoyes('conducteur')).toHaveLength(0);

    await user.type(champ(/^N° de permis/), 'DK-1');
    dater(/^Délivré le/, '2012-01-10');
    dater(/^Valable/, '2040-01-10');
    await user.type(screen.getByRole('spinbutton', { name: /^Années/ }), '10');
    for (const [liste, valeur] of [
      ['Type de permis', 'Léger'],
      ['Transporteur professionnel', 'Non'],
      ['Service', 'Privé'],
      ['Véhicule conduit', 'Léger'],
      ['Instruction suivie', 'Française'],
      ["Niveau d'instruction", 'Secondaire'],
      ['Zone de résidence', 'Dakar'],
    ]) {
      await user.selectOptions(
        screen.getByRole('combobox', { name: `${liste} (obligatoire)` }),
        valeur,
      );
    }
    await user.click(creer());

    await waitFor(() => expect(envoyes('conducteur')).toHaveLength(1));
    expect(envoyes('conducteur')[0]).toMatchObject({
      numero_permis: 'DK-1',
      type_permis: 'Leger',
      transporteur_professionnel: false,
      annees_experience: 10,
      prise_en_charge: null,
      patient: { last_name: 'Essai', name: 'Awa', site: 2 },
    });
    expect(envoyes('patient')).toHaveLength(0);
    await waitFor(() =>
      expect(envoyes('adulte')).toEqual([{ patient_id: 60, site_id: 2 }]),
    );
  }, 15_000);
});

describe('Nouveau patient — la personne est peut-être déjà connue', () => {
  test('numéro déjà pris : ouvrir la fiche, ou retirer le numéro', async () => {
    const user = await ouvrir();
    await remplir(user);
    await user.type(champ(/^Téléphone du patient/), '775726004');

    expect(
      await screen.findByText('Ce numéro est déjà enregistré'),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Ouvrir la fiche de Fatou Diop' }),
    ).toHaveAttribute('href', '/patients/42');

    await user.click(creer());
    expect(
      await screen.findByText(/Ce numéro appartient déjà à une autre fiche/),
    ).toBeVisible();
    expect(envoyes('patient')).toHaveLength(0);

    await user.click(
      screen.getByRole('button', { name: "C'est une autre personne" }),
    );
    expect(screen.getByText(/Numéro retiré/)).toHaveTextContent('Fatou Diop');
    await user.click(creer());
    await waitFor(() => expect(envoyes('patient')).toHaveLength(1));
    expect(envoyes('patient')[0]).not.toHaveProperty('phone_number');
  });

  test.each<[Role, boolean]>([
    ['STAFF', true],
    ['TECHNICIEN', false],
  ])('fiche à la corbeille : %s peut restaurer = %s', async (role, peut) => {
    const user = await ouvrir(role);
    await user.type(champ(/^Téléphone du patient/), '770000000');
    await screen.findByText(/à la corbeille/);
    const bouton = screen.queryByRole('button', { name: /^Restaurer/ });
    if (!peut) {
      expect(bouton).not.toBeInTheDocument();
      expect(screen.getByText(/demandez sa restauration/)).toBeVisible();
      return;
    }
    await user.click(bouton!);
    await waitFor(() =>
      expect(routeur.push).toHaveBeenCalledWith('/patients/43'),
    );
  });

  test('une fiche ressemblante arrête la création jusqu’à la réponse', async () => {
    server.use(candidats([CANDIDAT]));
    const user = await ouvrir();
    await remplir(user);
    expect(envoyes('candidats')).toHaveLength(0);
    await user.click(creer());

    expect(
      await screen.findByText('Une fiche ressemble à celle-ci'),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: /Ouvrir la fiche de Awa Essai/ }),
    ).toHaveAttribute('target', '_blank');
    expect(envoyes('patient')).toHaveLength(0);
    // Chaque recherche est inscrite au journal : une seule part, au clic.
    expect(envoyes('candidats')).toEqual([
      { name: 'Awa', last_name: 'Essai', annee_naissance: 1990 },
    ]);

    await user.click(
      screen.getByRole('button', { name: "C'est une autre personne" }),
    );
    await user.click(creer());
    await waitFor(() => expect(envoyes('patient')).toHaveLength(1));
  });

  test.each([403, 404, 429])(
    'une recherche refusée (%i) ne gêne pas la création',
    async (status) => {
      server.use(
        http.post(url('/depistage/patients/candidats/'), () =>
          HttpResponse.json({ detail: 'non' }, { status }),
        ),
      );
      const user = await ouvrir();
      await remplir(user);
      await user.click(creer());
      await waitFor(() => expect(envoyes('patient')).toHaveLength(1));
      expect(annonces).not.toHaveBeenCalledWith(
        expect.objectContaining({ type: 'error' }),
      );
    },
  );
});
