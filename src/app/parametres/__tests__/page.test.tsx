import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { mockClinicSettings } from '@/testing/mocks/handlers/clinic';
import { server } from '@/testing/mocks/server';
import { allerVers } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';

import nextConfig from '../../../../next.config.mjs';
import ParametresPage from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

let envois: { appel: string; corps: unknown }[];

const rubriques = async () =>
  within(
    await screen.findByRole('navigation', {
      name: 'Rubriques des paramètres',
    }),
  )
    .getAllByRole('link')
    .map((lien) => lien.textContent?.trim());
const ouvrir = (tab?: string) => {
  allerVers(tab ? `/parametres?tab=${tab}` : '/parametres?');
  return rendrePage(<ParametresPage />);
};

beforeEach(() => {
  seConnecter('ADMIN');
  envois = [];
  server.use(
    http.get(`${env.API_URL}/reglages/`, () =>
      HttpResponse.json({
        metier: [
          { cle: 'age_minimal_permis', valeur: 21, type: 'entier' },
          { cle: 'agent_profil_chat_modele', valeur: '' },
        ],
        infra: [],
        secrets: [],
      }),
    ),
    http.get(`${env.API_URL}/clinic/settings/`, () =>
      HttpResponse.json(mockClinicSettings),
    ),
    http.patch(
      `${env.API_URL}/clinic/settings/update/`,
      async ({ request }) => {
        envois.push({
          appel: 'clinic',
          corps: Object.fromEntries(await request.formData()),
        });
        return HttpResponse.json(mockClinicSettings);
      },
    ),
    http.get(`${env.API_URL}/billing/preferences/`, () =>
      HttpResponse.json({
        prefixe_facture: 'ESS',
        prochain_numero: 987,
        conditions_paiement: 'À réception',
        mention_legale: '',
        devise: 'XOF',
      }),
    ),
    http.put(`${env.API_URL}/billing/preferences/`, async ({ request }) => {
      envois.push({ appel: 'billing', corps: await request.json() });
      return HttpResponse.json({});
    }),
  );
});

describe('Paramètres : les rubriques', () => {
  test.each(['ADMIN', 'SUPERUSER'] as const)(
    '%s les a toutes, et arrive sur les réglages',
    async (role) => {
      seConnecter(role);
      ouvrir();
      expect(await rubriques()).toEqual([
        'Réglages',
        'Assistant IA',
        'Règles de saisie',
        'Agenda',
        'Facturation',
        'Établissement',
        'Médicaments',
      ]);
      expect(
        screen.getByRole('link', { name: 'Règles de saisie' }),
      ).toHaveAttribute('href', '/administration/regles-de-saisie');
      expect(screen.getByRole('link', { name: 'Réglages' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(await screen.findByLabelText('Trouver un réglage')).toBeVisible();
    },
  );

  test.each(['STAFF', 'DOCTEUR'] as const)(
    '%s : facturation et établissement, même en demandant une rubrique réservée',
    async (role) => {
      seConnecter(role);
      ouvrir('medicaments');
      expect(await rubriques()).toEqual(['Facturation', 'Établissement']);
      expect(await screen.findByDisplayValue('ESS')).toBeVisible();
      expect(screen.queryByText(/prescription/)).not.toBeInTheDocument();
    },
  );

  test('agent de saisie : sans droit de facturation, l’établissement seul', async () => {
    seConnecter('DATA_ENTRY');
    ouvrir();
    expect(await rubriques()).toEqual(['Établissement']);
  });

  test('technicien : pas d’accès', async () => {
    seConnecter('TECHNICIEN');
    ouvrir();
    await waitFor(() =>
      expect(screen.queryByText(/Vérification/)).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  test('mène aux réglages des notifications avec la permission', async () => {
    ouvrir('facturation');
    expect(
      await screen.findByRole('link', { name: 'Régler les notifications' }),
    ).toHaveAttribute('href', '/parametres/notifications');
  });

  test('une adresse gardée vers l’ancien onglet mène à ces réglages', async () => {
    const redirections = await nextConfig.redirects();
    expect(redirections).toContainEqual({
      source: '/parametres',
      has: [{ type: 'query', key: 'tab', value: 'rappels' }],
      destination: '/parametres/notifications',
      permanent: false,
    });
  });
});

describe('Paramètres : facturation', () => {
  test('accueil : modifie ce qui s’imprime, sans prochain numéro', async () => {
    seConnecter('STAFF');
    const user = ouvrir('facturation');
    const debut = await screen.findByLabelText(/^Début du numéro de facture/);
    expect(screen.queryByText(/987/)).not.toBeInTheDocument();
    await user.clear(debut);
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(
      await screen.findByText('Écrivez le début du numéro.'),
    ).toBeVisible();
    expect(envois).toEqual([]);

    await user.type(debut, 'NEW');
    await user.type(
      screen.getByLabelText('Mention en bas de facture'),
      'Merci',
    );
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() =>
      expect(envois).toEqual([
        {
          appel: 'billing',
          corps: {
            prefixe_facture: 'NEW',
            conditions_paiement: 'À réception',
            mention_legale: 'Merci',
          },
        },
      ]),
    );
  });

  test('médecin : lecture seule', async () => {
    seConnecter('DOCTEUR');
    ouvrir('facturation');
    expect(await screen.findByDisplayValue('ESS')).toBeDisabled();
    expect(screen.getByText('Lecture seule')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Enregistrer' }),
    ).not.toBeInTheDocument();
  });
});

describe('Paramètres : établissement', () => {
  test.each(['STAFF', 'DOCTEUR'] as const)(
    '%s lit sans modifier',
    async (role) => {
      seConnecter(role);
      ouvrir('clinique');
      expect(
        await screen.findByLabelText("Nom de l'établissement"),
      ).toBeDisabled();
      expect(screen.getByLabelText('Courriel')).toBeDisabled();
      expect(screen.getByText('Lecture seule')).toBeVisible();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    },
  );

  test('administrateur : modifie, mentions imprimées comprises', async () => {
    const user = ouvrir('clinique');
    const nom = await screen.findByLabelText("Nom de l'établissement");
    expect(screen.getByLabelText("N° d'établissement")).toBeEnabled();
    expect(
      screen.getByLabelText('Mentions légales en bas de page'),
    ).toBeEnabled();
    await user.clear(nom);
    await user.type(nom, 'Centre Essai');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(envois).toHaveLength(1));
    expect(envois[0].corps).toMatchObject({
      name: 'Centre Essai',
      mentions_legales: mockClinicSettings.mentions_legales,
    });
    // Les seuils cliniques se règlent dans le registre, avec un motif.
    expect(envois[0].corps).not.toHaveProperty('adult_min_age');
  });
});
