import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import {
  compteDeTest,
  listeDesComptes,
  pageDeTest,
} from '@/testing/comptes-de-test';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import AdministrationJournalPage from '../page';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const entree = (id: number, surcharge: Record<string, unknown> = {}) => ({
  id,
  timestamp: '2026-10-26T08:41:12Z',
  action: 'update',
  actor: { id: 2, email: 'awa@exemple.test', label: 'awa@exemple.test' },
  ip_address: '192.0.2.10',
  app_label: 'depistage',
  model: 'oculartension',
  model_label: 'ocular tension',
  object_id: '7',
  object_repr: 'ocular tension #7',
  changes: { od: ['•••', '•••'] },
  changes_redacted: true,
  ...surcharge,
});

let recues: Record<string, string>[];
let lignes: unknown[];
let total: number | undefined;

beforeEach(() => {
  recues = [];
  total = undefined;
  lignes = [
    entree(1),
    entree(2, {
      action: 'create',
      app_label: 'billing',
      model: 'facture',
      object_repr: 'Facture F-2026-014',
      changes: { montant: ['None', '5000'] },
      changes_redacted: false,
    }),
    entree(3, {
      action: 'delete',
      actor: { id: null, email: null, label: 'Système' },
      app_label: 'nouveau',
      model: 'inconnu',
      model_label: 'objet inconnu',
      changes: {},
    }),
  ];
});

function afficher(role: Role = 'ADMIN') {
  seConnecter(role);
  server.use(
    listeDesComptes([
      compteDeTest(2, 'TECHNICIEN', 'Awa'),
      compteDeTest(3, 'STAFF', 'Binta'),
    ]),
    http.get(`${env.API_URL}/logs/audit/audited-models/`, () =>
      HttpResponse.json([
        { app_label: 'billing', model: 'facture', label: 'facture' },
        { app_label: 'billing', model: 'lignefacture', label: 'ligne' },
      ]),
    ),
    http.get(`${env.API_URL}/logs/audit/`, ({ request }) => {
      recues.push(Object.fromEntries(new URL(request.url).searchParams));
      return HttpResponse.json(pageDeTest(lignes, total));
    }),
  );
  return rendrePage(<AdministrationJournalPage />);
}
const phrases = async () =>
  (await screen.findAllByRole('listitem')).map(({ textContent }) =>
    textContent?.replace(/\s+/g, ' '),
  );
const chercher = () =>
  screen.findByRole('searchbox', { name: 'Chercher dans le journal' });

describe('Journal des modifications', () => {
  test('chaque ligne est une phrase, avec le nom et le rôle', async () => {
    afficher();
    await screen.findByText('Awa Essai', { selector: 'li:first-child strong' });
    const [une, deux, trois] = await phrases();
    expect(une).toContain(
      "Awa Essai technicien a modifié la tension d'un examen",
    );
    expect(deux).toContain('Awa Essai technicien a créé une facture');
    expect(trois).toContain('Le système a supprimé « objet inconnu »');
  });

  test("l'administrateur sait d'emblée que les patients sont masqués", async () => {
    afficher('ADMIN');
    expect(
      await screen.findByText(
        /Patients et valeurs masqués : votre rôle ne lit pas les dossiers/,
      ),
    ).toBeVisible();
  });

  test('le super-utilisateur lit sans masque', async () => {
    afficher('SUPERUSER');
    expect(
      await screen.findByText('Qui a créé, modifié ou supprimé une donnée'),
    ).toBeVisible();
  });

  test("adresse IP, date et valeurs se lisent d'un clic", async () => {
    const user = afficher();
    const [masquee, , sansChamp] = await screen.findAllByRole('button', {
      name: /^Détails/,
    });
    expect(screen.queryByText('192.0.2.10')).not.toBeInTheDocument();
    await user.click(masquee);
    expect(masquee).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('192.0.2.10')).toBeVisible();
    expect(screen.getByText(/26 octobre 2026 à/)).toBeVisible();
    expect(
      screen.getByText(
        'Valeurs masquées : votre rôle ne lit pas les dossiers.',
      ),
    ).toBeVisible();
    await user.click(masquee);
    await user.click(sansChamp);
    expect(screen.queryByText('Avant, après')).not.toBeInTheDocument();
  });

  test("une valeur lisible montre l'avant et l'après", async () => {
    const user = afficher();
    const boutons = await screen.findAllByRole('button', { name: /^Détails/ });
    await user.click(boutons[1]);
    expect(screen.getByText('vide')).toBeVisible();
    expect(screen.getByText('5000')).toBeVisible();
    expect(screen.getByText('Facture F-2026-014')).toBeVisible();
  });

  test.each([
    ['awa', { actor_id: '2' }],
    ['a supprimé', { action: '2' }],
    ['une facture', { app_label: 'billing', model: 'facture' }],
    [
      '26/10/2026',
      { date_from: '2026-10-26T00:00:00', date_to: '2026-10-26T23:59:59' },
    ],
    ['F-2026-014', { search: 'F-2026-014' }],
  ])(
    '« %s » devient le filtre que connaît le serveur',
    async (texte, filtre) => {
      const user = afficher();
      await screen.findAllByRole('listitem');
      await user.type(await chercher(), texte);
      await waitFor(() =>
        expect(recues.at(-1)).toEqual({ limit: '20', offset: '0', ...filtre }),
      );
    },
  );

  test('plusieurs réponses : on choisit', async () => {
    const user = afficher();
    await screen.findAllByRole('listitem');
    await user.type(await chercher(), 'essai');
    const choix = await screen.findByRole('group', {
      name: 'Précisez la recherche',
    });
    await user.click(
      within(choix).getByRole('button', { name: 'Binta Essai' }),
    );
    await waitFor(() => expect(recues.at(-1)).toMatchObject({ actor_id: '3' }));
    expect(await chercher()).toHaveValue('Binta Essai');
  });

  test('les dates sont derrière un bouton', async () => {
    const user = afficher();
    await user.click(await screen.findByRole('button', { name: 'Dates' }));
    await user.type(screen.getByLabelText('Du'), '2026-10-01');
    await waitFor(() =>
      expect(recues.at(-1)).toMatchObject({ date_from: '2026-10-01T00:00:00' }),
    );
  });

  test('une recherche repart de la première page', async () => {
    total = 45;
    const user = afficher();
    await user.click(await screen.findByRole('button', { name: 'Suivant' }));
    await waitFor(() => expect(recues.at(-1)).toMatchObject({ offset: '20' }));
    expect(await screen.findByText('Page 2 sur 3')).toBeVisible();
    await user.type(await chercher(), 'awa');
    await waitFor(() =>
      expect(recues.at(-1)).toMatchObject({ actor_id: '2', offset: '0' }),
    );
  });

  test('rien ne correspond : « Tout afficher » remet la liste', async () => {
    const user = afficher();
    await screen.findAllByRole('listitem');
    const toutes = lignes;
    lignes = [];
    await user.type(await chercher(), 'zzz');
    expect(
      await screen.findByText('Aucune ligne ne correspond.'),
    ).toBeVisible();
    lignes = toutes;
    await user.click(screen.getByRole('button', { name: 'Tout afficher' }));
    expect(await screen.findAllByRole('listitem')).toHaveLength(3);
    expect(await chercher()).toHaveValue('');
  });

  test.each([
    [
      'en échec',
      () => new HttpResponse(null, { status: 500 }),
      /n'a pas pu être chargée/,
    ],
    [
      'en attente',
      () => new Promise<never>(() => undefined),
      /se charge encore/,
    ],
  ])(
    'liste des comptes %s : ne conclut pas qu’il n’y a rien',
    async (_, reponse, dit) => {
      const user = afficher();
      server.use(http.get(`${env.API_URL}/users/`, reponse));
      await screen.findAllByRole('listitem');
      await user.type(screen.getByRole('searchbox'), 'awa');
      expect(
        await screen.findByText(/La recherche par personne est indisponible/),
      ).toHaveTextContent(dit);
      expect(
        screen.queryByText('Aucune ligne ne correspond.'),
      ).not.toBeInTheDocument();
    },
  );

  test('un échec ne se lit pas comme un journal vide', async () => {
    const user = afficher();
    server.use(
      http.get(
        `${env.API_URL}/logs/audit/`,
        () => new HttpResponse(null, { status: 500 }),
        { once: true },
      ),
    );
    expect(
      await screen.findByText(/Il n'est pas vide pour autant/),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findAllByRole('listitem')).toHaveLength(3);
  });

  test('sans le droit, le droit qui manque est nommé', async () => {
    afficher('STAFF');
    expect(
      await screen.findByText(/journaux de sécurité et des modifications/),
    ).toBeVisible();
    expect(recues).toEqual([]);
  });
});
