import { http, HttpResponse, type JsonBodyType } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, userEvent, within } from '@/testing/test-utils';

import ReglesDeSaisiePage from '../page';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const regle = (partiel: Record<string, string>) => ({
  code: 'a',
  domaine: 'Examen enfant',
  champ: 'composant.champ_technique',
  regle: 'Une règle.',
  statut: 'validee',
  source: 'Médecin référent',
  date_validation: '2026-09-18',
  incident: '',
  applique_dans: 'apps/exemple/modele.py',
  ...partiel,
});
const REGLES = [
  regle({ code: 'a', regle: 'Règle validée.', incident: 'Saisies refusées.' }),
  regle({
    code: 'b',
    regle: 'Règle à valider.',
    statut: 'a_valider',
    source: '',
    date_validation: '',
  }),
];

const repondre = (corps: JsonBodyType, status = 200) =>
  server.use(
    http.get(`${env.API_URL}/depistage/regles-saisie/`, () =>
      HttpResponse.json(corps, { status }),
    ),
  );
const ouvrir = (role: Role = 'DOCTEUR') => {
  seConnecter(role);
  return rendrePage(<ReglesDeSaisiePage />);
};

describe('Règles de saisie', () => {
  test.each(['DOCTEUR', 'ADMIN', 'SUPERUSER'] as const)(
    '%s lit l’état de chaque règle et qui l’a décidée',
    async (role) => {
      repondre({ regles: REGLES, a_valider: 1 });
      ouvrir(role);

      const validee = (await screen.findByText('Règle validée.')).closest(
        'li',
      ) as HTMLElement;
      expect(
        within(validee).getByText('Médecin référent, 18/09/2026'),
      ).toBeVisible();
      expect(within(validee).getByText('Validée')).toBeVisible();
      const attente = screen
        .getByText('Règle à valider.')
        .closest('li') as HTMLElement;
      expect(within(attente).getByText('À valider')).toBeVisible();
      expect(
        within(attente).getByText('Sans validation clinique'),
      ).toBeVisible();
      expect(
        screen.getByText(/1 règle sur 2 s'applique sans validation clinique/),
      ).toBeVisible();
      // Ni nom de champ technique, ni emplacement dans le code.
      expect(screen.queryByText(/champ_technique/)).not.toBeInTheDocument();
      expect(screen.queryByText(/modele\.py/)).not.toBeInTheDocument();
    },
  );

  test('déplier une règle montre son origine', async () => {
    repondre({ regles: REGLES, a_valider: 1 });
    const user = userEvent.setup();
    ouvrir();

    const origine = await screen.findByText("À l'origine : Saisies refusées.");
    expect(origine.closest('details')).not.toHaveAttribute('open');
    await user.click(screen.getByText('Règle validée.'));
    expect(origine.closest('details')).toHaveAttribute('open');
  });

  test('les tuiles filtrent, et un état vide ramène à tout', async () => {
    repondre({ regles: REGLES, a_valider: 1 });
    const user = userEvent.setup();
    ouvrir();

    await user.click(await screen.findByRole('button', { name: /À valider/ }));
    expect(screen.getByText('Règle à valider.')).toBeVisible();
    expect(screen.queryByText('Règle validée.')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Décisions de/ }));
    expect(screen.getByText('Aucune règle dans cet état.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Tout afficher' }));
    expect(screen.getByText('Règle validée.')).toBeVisible();
  });

  test('fermé par le serveur : un état clair', async () => {
    repondre({ detail: 'Interdit.' }, 403);
    ouvrir();

    expect(
      await screen.findByText("Cet écran n'est pas ouvert ici"),
    ).toBeVisible();
    expect(screen.queryByText('Interdit.')).not.toBeInTheDocument();
  });

  test('une panne se dit et se réessaie', async () => {
    repondre({}, 500);
    const user = userEvent.setup();
    ouvrir();

    await screen.findByText("Les règles n'ont pas pu être chargées.");
    repondre({ regles: REGLES, a_valider: 1 });
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText('Règle validée.')).toBeVisible();
  });
});
