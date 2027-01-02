import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';

import { ChangerMotDePasse } from '../changer-mot-de-passe';

const auth = vi.hoisted(() => ({ logoutWithRedirect: vi.fn() }));
vi.mock('@/lib/auth', () => ({
  useSession: () => ({ data: {} }),
  useLogout: () => auth,
}));

const CHANGEMENT = `${env.API_URL}/users/password/change/`;
const bouton = () =>
  screen.getByRole('button', { name: 'Changer le mot de passe' });

async function remplir(
  saisie: { actuel?: string; nouveau?: string; confirme?: string } = {},
) {
  const { actuel = 'AncienMdp1!', nouveau = 'NouveauMdp1!' } = saisie;
  const { confirme = nouveau } = saisie;
  render(<ChangerMotDePasse />, { wrapper: QueryWrapper });
  const saisir = (libelle: string, texte: string) =>
    texte
      ? userEvent.type(screen.getByLabelText(libelle), texte)
      : Promise.resolve();
  await saisir('Mot de passe actuel', actuel);
  await saisir('Nouveau mot de passe (8 caractères au moins)', nouveau);
  await saisir('Confirmer le nouveau mot de passe', confirme);
  await userEvent.click(bouton());
}

beforeEach(() => {
  auth.logoutWithRedirect.mockReset();
  useNotifications.setState({ notifications: [] });
});

describe('ChangerMotDePasse', () => {
  test.each([
    [{ actuel: '' }, 'Écrivez votre mot de passe actuel.'],
    [{ nouveau: '', confirme: '' }, 'Écrivez le nouveau mot de passe.'],
    [
      { nouveau: 'court', confirme: 'court' },
      'Trop court : il faut 8 caractères au moins.',
    ],
    [{ confirme: 'AutreMdp1!' }, 'Les deux mots de passe sont différents.'],
  ])('saisie %o : « %s », sans appel', async (saisie, message) => {
    let appels = 0;
    server.use(
      http.post(CHANGEMENT, () => {
        appels += 1;
        return HttpResponse.json({});
      }),
    );
    await remplir(saisie);
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(appels).toBe(0);
  });

  test('envoie l’ancien et le nouveau, prévient que tout est fermé, puis ramène à la connexion', async () => {
    let corps: unknown;
    server.use(
      http.post(CHANGEMENT, async ({ request }) => {
        corps = await request.json();
        return HttpResponse.json({ detail: 'ok' });
      }),
    );
    await remplir();

    await waitFor(() =>
      expect(corps).toEqual({
        current_password: 'AncienMdp1!',
        new_password: 'NouveauMdp1!',
      }),
    );
    await waitFor(() =>
      expect(useNotifications.getState().notifications).toMatchObject([
        {
          type: 'success',
          title: 'Mot de passe changé.',
          message: expect.stringMatching(/toutes vos sessions sont fermées/i),
        },
      ]),
    );
    // Un second envoi échouerait : l'ancien mot de passe n'existe plus.
    expect(bouton()).toBeDisabled();
    await waitFor(
      () => expect(auth.logoutWithRedirect).toHaveBeenCalledTimes(1),
      { timeout: 3000 },
    );
  });

  test('ancien mot de passe faux : la raison du serveur, et on reste connecté', async () => {
    server.use(
      http.post(CHANGEMENT, () =>
        HttpResponse.json(
          { detail: 'Mot de passe actuel incorrect.' },
          { status: 400 },
        ),
      ),
    );
    await remplir();
    await waitFor(() =>
      expect(useNotifications.getState().notifications).toMatchObject([
        { type: 'error', message: 'Mot de passe actuel incorrect.' },
      ]),
    );
    expect(bouton()).toBeEnabled();
    expect(auth.logoutWithRedirect).not.toHaveBeenCalled();
  });
});
