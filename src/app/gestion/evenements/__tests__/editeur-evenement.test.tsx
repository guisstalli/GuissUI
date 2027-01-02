import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { delay, HttpResponse, http } from 'msw';

import ModifierEvenementPage from '@/app/gestion/evenements/[id]/modifier/page';
import { EditeurEvenement } from '@/app/gestion/evenements/editeur-evenement';
import { env } from '@/config/env';
import type { EventStaff } from '@/features/events/types/schemas';
import {
  eventsHandlers,
  mockImageEvenement,
  mockStaffEvents,
} from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import {
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';

const routeur = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => routeur,
  useParams: () => ({ id: '1' }),
}));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => children,
}));
// L'éditeur a ses propres tests ; ici, un champ suffit.
vi.mock('next/dynamic', () => ({
  default:
    () =>
    ({
      valeur,
      onChange,
    }: {
      valeur: string;
      onChange: (html: string) => void;
    }) => (
      <textarea
        aria-label="Texte"
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
      />
    ),
}));

// Parcours complets au clavier : lents quand la machine est chargée.
vi.setConfig({ testTimeout: 20_000 });

const evenement = (partiel: Partial<EventStaff> = {}): EventStaff => ({
  ...mockStaffEvents[0],
  titre: 'Dépistage Thiès',
  date_event: '2090-06-03',
  date_fin: null,
  heure_debut: '08:00:00',
  heure_fin: '17:00:00',
  lieu: 'Mairie',
  site_id: 7,
  description: 'Ancien texte',
  ...partiel,
});

/** État de publication connu du serveur : une modification ne le change pas. */
let publication: EventStaff['publication'];
let envois: { route: string; corps: Record<string, unknown> }[];

beforeEach(() => {
  envois = [];
  seConnecter('STAFF');
  publication = 'publie';
  vi.clearAllMocks();
  URL.createObjectURL = vi.fn(() => 'blob:photo');
  URL.revokeObjectURL = vi.fn();
  vi.stubGlobal('createImageBitmap', () =>
    Promise.resolve({ width: 1600, height: 900, close: () => undefined }),
  );
  server.use(...eventsHandlers);
  server.use(
    http.get(`${env.API_URL}/depistage/sites/`, () =>
      HttpResponse.json({
        count: 1,
        next: null,
        previous: null,
        results: [
          { id: 7, libelle: 'Mairie Thiès Nord', code: 'MTN', is_active: true },
        ],
      }),
    ),
    http.post(`${env.API_URL}/events/creer/`, async ({ request }) => {
      const corps = (await request.json()) as Record<string, unknown>;
      envois.push({ route: 'creer', corps });
      return HttpResponse.json(
        { ...evenement(), ...corps, id: 99 },
        { status: 201 },
      );
    }),
    http.put(`${env.API_URL}/events/:id/modifier/`, async ({ request }) => {
      const corps = (await request.json()) as Record<string, unknown>;
      envois.push({ route: 'modifier', corps });
      return HttpResponse.json({ ...evenement({ publication }), ...corps });
    }),
    http.post(`${env.API_URL}/events/images/`, () => {
      envois.push({ route: 'images', corps: {} });
      return HttpResponse.json(mockImageEvenement, { status: 201 });
    }),
    http.post(`${env.API_URL}/events/:id/publier/`, ({ params }) => {
      envois.push({ route: `publier ${String(params.id)}`, corps: {} });
      return HttpResponse.json(evenement({ publication: 'publie' }));
    }),
  );
});

const rendre = (ui: React.ReactElement) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  rtlRender(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return userEvent.setup({ pointerEventsCheck: 0 });
};

const cliquer = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(screen.getByRole('button', { name }));
const routes = () => envois.map((e) => e.route);
const PHOTO = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });

describe('Créer un événement', () => {
  test('dit ce qui manque et n’envoie rien', async () => {
    const user = rendre(<EditeurEvenement />);
    await cliquer(user, 'Enregistrer le brouillon');

    expect(await screen.findByText('Donnez un titre.')).toBeVisible();
    expect(screen.getByText('Choisissez la date.')).toBeVisible();
    expect(screen.getByText('Choisissez le site.')).toBeVisible();
    expect(
      screen.getByText('Indiquez le lieu : il paraît sur la page publique.'),
    ).toBeVisible();
    // Le public ne se choisit pas à la place de la personne.
    expect(screen.getByText('Choisissez le public.')).toBeVisible();
    for (const choix of screen.getAllByRole('radio')) {
      expect(choix).not.toBeChecked();
    }
    expect(envois).toEqual([]);
  });

  test('enregistre un brouillon, puis donne sa propre adresse à la page', async () => {
    const user = rendre(<EditeurEvenement />);
    await user.type(screen.getByLabelText('Titre'), 'Journée');
    await user.type(screen.getByLabelText('Date'), '2090-01-10');
    await user.click(screen.getByRole('radio', { name: 'Adultes' }));
    await user.click(screen.getByRole('combobox', { name: 'Site' }));
    await user.click(
      await screen.findByRole('option', { name: 'Mairie Thiès Nord' }),
    );
    // Le lieu reprend le nom du site : rien à saisir deux fois.
    expect(screen.getByLabelText('Lieu précis')).toHaveValue(
      'Mairie Thiès Nord',
    );
    await user.click(screen.getByRole('switch', { name: 'Gratuit' }));
    await cliquer(user, 'Enregistrer le brouillon');

    await waitFor(() =>
      expect(routeur.replace).toHaveBeenCalledWith(
        '/gestion/evenements/99/modifier',
      ),
    );
    expect(envois).toEqual([
      {
        route: 'creer',
        corps: expect.objectContaining({
          titre: 'Journée',
          site_id: 7,
          date_fin: null,
          heure_debut: '08:00',
          heure_fin: '16:00',
          type_examen: 'adulte',
          pour_conducteurs: false,
          gratuit: true,
          publication: 'brouillon',
          affiche_id: null,
        }),
      },
    ]);
    expect(screen.getByText('Brouillon enregistré')).toBeVisible();
  });

  test('ne change pas d’adresse tant qu’une saisie est en cours', async () => {
    server.use(
      http.post(`${env.API_URL}/events/creer/`, async ({ request }) => {
        const corps = (await request.json()) as Record<string, unknown>;
        await delay(800);
        publication = 'brouillon';
        return HttpResponse.json(
          { ...evenement(), ...corps, id: 99 },
          { status: 201 },
        );
      }),
    );
    const user = rendre(<EditeurEvenement />);
    const titre = screen.getByLabelText('Titre');
    await user.type(titre, 'Journée');
    await user.type(screen.getByLabelText('Date'), '2090-01-10');
    await user.click(screen.getByRole('radio', { name: 'Adultes' }));
    await user.click(screen.getByRole('combobox', { name: 'Site' }));
    await user.click(
      await screen.findByRole('option', { name: 'Mairie Thiès Nord' }),
    );
    await cliquer(user, 'Enregistrer le brouillon');
    await screen.findByRole('button', { name: 'Enregistrement…' });
    await user.type(titre, ' 2');

    await screen.findByRole('button', { name: 'Publier sur le site' });
    expect(titre).toHaveValue('Journée 2');
    // Changer d'adresse rechargerait l'écran, et perdrait la saisie.
    expect(routeur.replace).not.toHaveBeenCalled();

    await cliquer(user, 'Enregistrer le brouillon');
    await waitFor(() => expect(routeur.replace).toHaveBeenCalled());
  });
});

describe('Créer et mettre en ligne', () => {
  const remplir = async (
    user: ReturnType<typeof userEvent.setup>,
    cible: string,
  ) => {
    await user.type(screen.getByLabelText('Titre'), 'Journée');
    await user.type(screen.getByLabelText('Date'), '2090-01-10');
    await user.click(screen.getByRole('radio', { name: cible }));
    await user.click(screen.getByRole('combobox', { name: 'Site' }));
    await user.click(
      await screen.findByRole('option', { name: 'Mairie Thiès Nord' }),
    );
  };

  test.each([
    ['Enfants', 'enfant', false],
    ['Adultes et enfants', 'les_deux', false],
    ['Conducteurs', 'adulte', true],
  ])(
    '« Créer » publie, puis mène à la page publique — %s',
    async (cible, type_examen, pour_conducteurs) => {
      server.use(
        http.post(`${env.API_URL}/events/:id/publier/`, () => {
          envois.push({ route: 'publier', corps: {} });
          return HttpResponse.json(
            evenement({ id: 99, slug: 'journee', publication: 'publie' }),
          );
        }),
      );
      const user = rendre(<EditeurEvenement />);
      await remplir(user, cible);
      await cliquer(user, "Créer l'événement");

      expect(
        await screen.findByRole('heading', { name: 'Événement planifié' }),
      ).toBeVisible();
      expect(routes()).toEqual(['creer', 'publier']);
      expect(envois[0].corps).toMatchObject({ type_examen, pour_conducteurs });
      expect(
        screen.getByRole('link', { name: 'Voir la page publique' }),
      ).toHaveAttribute('href', '/public/evenements/journee');
      expect(
        screen.getByRole('link', { name: 'Retour aux événements' }),
      ).toHaveAttribute('href', '/gestion/evenements');
      expect(routeur.replace).not.toHaveBeenCalled();
    },
  );

  test('changer de site change le lieu, sauf s’il a été précisé', async () => {
    server.use(
      http.get(`${env.API_URL}/depistage/sites/`, () =>
        HttpResponse.json({
          count: 2,
          next: null,
          previous: null,
          results: [
            { id: 7, libelle: 'Thiès', code: 'THS', is_active: true },
            { id: 8, libelle: 'Dakar', code: 'DKR', is_active: true },
          ],
        }),
      ),
    );
    const user = rendre(<EditeurEvenement />);
    const choisir = async (name: string) => {
      await user.click(screen.getByRole('combobox', { name: 'Site' }));
      await user.click(await screen.findByRole('option', { name }));
    };
    const lieu = screen.getByLabelText('Lieu précis');

    await choisir('Thiès');
    expect(lieu).toHaveValue('Thiès');
    await choisir('Dakar');
    expect(lieu).toHaveValue('Dakar');

    await user.type(lieu, ', école');
    await choisir('Thiès');
    expect(lieu).toHaveValue('Dakar, école');
  });

  test('la description est repliée tant qu’elle est vide', async () => {
    const user = rendre(<EditeurEvenement />);
    expect(screen.queryByLabelText('Texte')).not.toBeInTheDocument();
    await cliquer(user, 'Description (facultatif)');
    expect(screen.getByLabelText('Texte')).toBeVisible();
  });
});

describe('Modifier un événement', () => {
  const brouillon = (partiel: Partial<EventStaff> = {}) => {
    publication = 'brouillon';
    return evenement({ publication, ...partiel });
  };

  test('reprend l’événement, ancien texte compris', () => {
    rendre(<EditeurEvenement event={brouillon()} />);
    // HH:MM:SS servi par l'API, HH:MM attendu par le champ `time`.
    expect(screen.getByLabelText('Début')).toHaveValue('08:00');
    expect(screen.getByLabelText('Texte')).toHaveValue('<p>Ancien texte</p>');
  });

  test('un événement créé sans site oblige à en choisir un', async () => {
    const user = rendre(
      <EditeurEvenement event={brouillon({ site_id: null })} />,
    );
    await cliquer(user, 'Enregistrer le brouillon');
    expect(await screen.findByText('Choisissez le site.')).toBeVisible();
    expect(envois).toEqual([]);
  });

  test('envoie la photo, l’événement, puis publie', async () => {
    const user = rendre(<EditeurEvenement event={brouillon()} />);
    await user.upload(screen.getByLabelText('Fichier de la photo'), PHOTO);
    await screen.findByLabelText('Ce que montre la photo');

    await cliquer(user, 'Publier sur le site');
    expect(
      await screen.findByText('Dites ce que montre la photo avant de publier.'),
    ).toBeVisible();
    expect(
      screen.getByText('Indiquez l’auteur et la licence avant de publier.'),
    ).toBeVisible();
    expect(envois).toEqual([]);

    await user.type(
      screen.getByLabelText('Ce que montre la photo'),
      'Une file',
    );
    await user.type(screen.getByLabelText('Auteur et licence'), 'Awa');
    await cliquer(user, 'Publier sur le site');

    expect(
      await screen.findByRole('heading', { name: 'Événement planifié' }),
    ).toBeVisible();
    expect(routes()).toEqual(['images', 'modifier', 'publier 1']);
    expect(envois[1].corps).toMatchObject({
      affiche_id: mockImageEvenement.id,
      description_html: '<p>Ancien texte</p>',
    });
  });

  test('un refus de publication garde le brouillon enregistré', async () => {
    server.use(
      http.post(`${env.API_URL}/events/:id/publier/`, () =>
        HttpResponse.json({ message: 'Refusé' }, { status: 400 }),
      ),
    );
    const user = rendre(<EditeurEvenement event={brouillon()} />);
    await user.type(screen.getByLabelText('Titre'), ' Nord');
    expect(screen.getByText('Modifications non enregistrées')).toBeVisible();
    await cliquer(user, 'Publier sur le site');
    expect(await screen.findByText('Brouillon enregistré')).toBeVisible();
    expect(screen.getByLabelText('Titre')).toHaveValue('Dépistage Thiès Nord');
  });

  test('refuse une photo trop petite', async () => {
    vi.stubGlobal('createImageBitmap', () =>
      Promise.resolve({ width: 800, height: 600, close: () => undefined }),
    );
    const user = rendre(<EditeurEvenement event={brouillon()} />);
    await user.upload(screen.getByLabelText('Fichier de la photo'), PHOTO);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Photo trop petite : il faut au moins 1200 × 675 pixels.',
    );
  });

  test('un événement publié s’enregistre sans toucher à sa publication', async () => {
    const user = rendre(<EditeurEvenement event={evenement()} />);
    await user.type(screen.getByLabelText('Titre'), ' 2');
    await cliquer(user, 'Enregistrer les modifications');
    await waitFor(() => expect(routes()).toEqual(['modifier']));
    expect(envois[0].corps).not.toHaveProperty('publication');
    expect(
      await screen.findByRole('heading', {
        name: 'Modifications enregistrées',
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Voir la page publique' }),
    ).toHaveAttribute('href', `/public/evenements/${evenement().slug}`);
  });

  test('retirer du site demande confirmation, avec le nombre d’inscrits', async () => {
    let retraits = 0;
    server.use(
      http.post(`${env.API_URL}/events/:id/depublier/`, () => {
        retraits += 1;
        return HttpResponse.json(evenement({ publication: 'brouillon' }));
      }),
    );
    const user = rendre(<EditeurEvenement event={evenement()} />);
    await cliquer(user, 'Retirer du site');

    const fenetre = await screen.findByRole('dialog', {
      name: 'Retirer « Dépistage Thiès » du site ?',
    });
    expect(
      await within(fenetre).findByText('2 inscrits sont concernés.'),
    ).toBeVisible();
    expect(retraits).toBe(0);

    await user.click(
      within(fenetre).getByRole('button', { name: 'Garder sur le site' }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(retraits).toBe(0);

    await cliquer(user, 'Retirer du site');
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Oui, retirer du site',
      }),
    );
    expect(
      await screen.findByRole('button', { name: 'Publier sur le site' }),
    ).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(retraits).toBe(1);
  });

  test('ce qui est tapé pendant l’enregistrement est gardé', async () => {
    server.use(
      http.put(`${env.API_URL}/events/:id/modifier/`, async ({ request }) => {
        const corps = (await request.json()) as Record<string, unknown>;
        envois.push({ route: 'modifier', corps });
        await delay(envois.length === 1 ? 800 : 0);
        return HttpResponse.json({ ...evenement(), ...corps });
      }),
    );
    const user = rendre(<EditeurEvenement event={evenement()} />);
    const titre = screen.getByLabelText('Titre');
    await user.type(titre, ' A');
    await cliquer(user, 'Enregistrer les modifications');
    await screen.findByRole('button', { name: 'Enregistrement…' });
    await user.type(titre, ' B');

    await screen.findByRole('button', {
      name: 'Enregistrer les modifications',
    });
    expect(titre).toHaveValue('Dépistage Thiès A B');
    expect(screen.getByText('Modifications non enregistrées')).toBeVisible();

    await cliquer(user, 'Enregistrer les modifications');
    expect(
      await screen.findByRole('heading', {
        name: 'Modifications enregistrées',
      }),
    ).toBeVisible();
    expect(envois.map((e) => e.corps.titre)).toEqual([
      'Dépistage Thiès A',
      'Dépistage Thiès A B',
    ]);
  });

  test('un texte de photo corrigé pendant l’envoi est gardé', async () => {
    server.use(
      http.post(`${env.API_URL}/events/images/`, async () => {
        await delay(800);
        return HttpResponse.json(
          { ...mockImageEvenement, alt: 'Une file', credit: 'Awa' },
          { status: 201 },
        );
      }),
    );
    const user = rendre(<EditeurEvenement event={brouillon()} />);
    await user.upload(screen.getByLabelText('Fichier de la photo'), PHOTO);
    await user.type(
      await screen.findByLabelText('Ce que montre la photo'),
      'Une file',
    );
    const auteur = screen.getByLabelText('Auteur et licence');
    await user.type(auteur, 'Awa');
    await cliquer(user, 'Enregistrer le brouillon');
    await screen.findByRole('button', { name: 'Enregistrement…' });
    await user.type(auteur, ' Ndiaye');

    await screen.findByRole('button', { name: 'Publier sur le site' });
    expect(screen.getByLabelText('Auteur et licence')).toHaveValue(
      'Awa Ndiaye',
    );
    expect(screen.getByText('Modifications non enregistrées')).toBeVisible();
  });

  test('corrige l’auteur d’une photo sans la renvoyer', async () => {
    server.use(
      http.patch(
        `${env.API_URL}/events/images/:imageId/`,
        async ({ request }) => {
          const corps = (await request.json()) as Record<string, unknown>;
          envois.push({ route: 'textes photo', corps });
          return HttpResponse.json({ ...mockImageEvenement, ...corps });
        },
      ),
    );
    const user = rendre(
      <EditeurEvenement event={brouillon({ affiche: mockImageEvenement })} />,
    );
    const auteur = await screen.findByLabelText('Auteur et licence');
    await user.clear(auteur);
    await user.type(auteur, 'Modou, CC BY 4.0');
    await cliquer(user, 'Enregistrer le brouillon');

    await waitFor(() => expect(routes()).toEqual(['textes photo', 'modifier']));
    expect(envois[0].corps).toEqual({
      alt: mockImageEvenement.alt,
      credit: 'Modou, CC BY 4.0',
    });
  });

  test('prévient avant de quitter avec une saisie non enregistrée', async () => {
    const user = rendre(<EditeurEvenement event={brouillon()} />);
    await user.type(screen.getByLabelText('Titre'), ' Nord');
    await user.click(
      screen.getByRole('link', { name: 'Retour aux événements' }),
    );
    expect(
      await screen.findByText('Des modifications ne sont pas enregistrées.'),
    ).toBeVisible();
    expect(routeur.push).not.toHaveBeenCalled();
    await cliquer(user, 'Quitter sans enregistrer');
    expect(routeur.push).toHaveBeenCalledWith('/gestion/evenements');
  });
});

describe('Page de modification', () => {
  test('le technicien n’a pas l’écran', async () => {
    seConnecter('TECHNICIEN');
    rendre(<ModifierEvenementPage />);
    expect(await screen.findByText(/Gérer les événements/)).toBeVisible();
    expect(screen.queryByLabelText('Titre')).not.toBeInTheDocument();
  });

  const servir = (event: EventStaff) =>
    server.use(
      http.get(`${env.API_URL}/events/:id/`, () => HttpResponse.json(event)),
    );

  test('ouvre l’événement planifié', async () => {
    servir(evenement());
    rendre(<ModifierEvenementPage />);
    expect(await screen.findByLabelText('Titre')).toHaveValue(
      'Dépistage Thiès',
    );
  });

  test('un dépistage commencé ne se modifie plus', async () => {
    servir(evenement({ statut: 'en_cours' }));
    rendre(<ModifierEvenementPage />);
    expect(await screen.findByText(/ne se modifie plus/)).toBeVisible();
  });

  test('un événement absent le dit', async () => {
    server.use(
      http.get(
        `${env.API_URL}/events/:id/`,
        () => new HttpResponse(null, { status: 404 }),
      ),
    );
    rendre(<ModifierEvenementPage />);
    expect(await screen.findByText('Événement introuvable')).toBeVisible();
  });
});
