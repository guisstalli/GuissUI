import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { rtlRender, screen, userEvent, waitFor } from '@/testing/test-utils';

import { DialogueSignaler } from '../dialogue-signaler';

const sortie = {
  id: 1,
  type_examen: 'adulte',
  examen_id: 12,
  constat: '',
  profil_destinataire: 'medecin',
  destinataire: null,
  message: 'À rattacher au site de Thiès',
  auteur: { id: 3, nom: 'A. F.' },
  statut: 'ouvert',
  traite_par: null,
  traite_le: null,
  created: '2026-12-15T10:00:00Z',
};

function rendre(
  props: Partial<React.ComponentProps<typeof DialogueSignaler>> = {},
) {
  const onOpenChange = vi.fn();
  rtlRender(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <DialogueSignaler open onOpenChange={onOpenChange} {...props} />
    </QueryClientProvider>,
  );
  return { onOpenChange };
}

describe('Dialogue « Signaler à… »', () => {
  test('exige le profil et le message avant tout envoi', async () => {
    let appels = 0;
    server.use(
      http.post(`${env.API_URL}/signalements/create/`, () => {
        appels += 1;
        return HttpResponse.json(sortie, { status: 201 });
      }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    rendre({ examen: { typeExamen: 'adulte', examenId: 12 } });
    await user.click(
      screen.getByRole('button', { name: 'Envoyer le signalement' }),
    );

    expect(
      await screen.findByText('Choisissez le profil à prévenir.'),
    ).toBeVisible();
    expect(screen.getByText("Écrivez ce qu'il faut regarder.")).toBeVisible();
    // Les erreurs sont rattachées à leur champ, pas seulement affichées.
    expect(screen.getByLabelText('Profil prévenu')).toHaveAccessibleDescription(
      'Choisissez le profil à prévenir.',
    );
    expect(screen.getByLabelText('Message')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(appels).toBe(0);
  });

  test("envoie l'examen connu, le profil et le message, puis se ferme", async () => {
    let corps: Record<string, unknown> | null = null;
    server.use(
      http.post(`${env.API_URL}/signalements/create/`, async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(sortie, { status: 201 });
      }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    const { onOpenChange } = rendre({
      examen: { typeExamen: 'enfant', examenId: 12 },
    });
    await user.selectOptions(
      screen.getByLabelText('Profil prévenu'),
      'medecin',
    );
    await user.type(
      screen.getByLabelText('Message'),
      'À rattacher au site de Thiès',
    );
    await user.click(
      screen.getByRole('button', { name: 'Envoyer le signalement' }),
    );

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(corps).toEqual({
      type_examen: 'enfant',
      examen_id: 12,
      profil_destinataire: 'medecin',
      message: 'À rattacher au site de Thiès',
    });
    // L'examen est connu : on ne le redemande pas.
    expect(
      screen.queryByLabelText("Numéro de l'examen"),
    ).not.toBeInTheDocument();
  });

  test("sur l'écran Qualité, l'examen et l'anomalie se saisissent", async () => {
    let corps: Record<string, unknown> | null = null;
    server.use(
      http.post(`${env.API_URL}/signalements/create/`, async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(sortie, { status: 201 });
      }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    rendre({ constats: [{ code: 'sans_site', libelle: 'Examen sans site' }] });
    await user.type(screen.getByLabelText("Numéro de l'examen"), '77');
    await user.selectOptions(
      screen.getByLabelText(/Anomalie constatée/),
      'sans_site',
    );
    await user.selectOptions(screen.getByLabelText('Profil prévenu'), 'saisie');
    await user.type(screen.getByLabelText('Message'), 'Site à renseigner');
    await user.click(
      screen.getByRole('button', { name: 'Envoyer le signalement' }),
    );

    await waitFor(() => expect(corps).not.toBeNull());
    expect(corps).toMatchObject({
      type_examen: 'adulte',
      examen_id: 77,
      constat: 'sans_site',
      profil_destinataire: 'saisie',
    });
  });

  test('le refus du serveur (403 « vos examens seulement ») est affiché tel quel, le dialogue reste ouvert', async () => {
    server.use(
      http.post(`${env.API_URL}/signalements/create/`, () =>
        HttpResponse.json(
          {
            detail:
              'Vous ne pouvez signaler que les examens que vous avez saisis.',
          },
          { status: 403 },
        ),
      ),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    const { onOpenChange } = rendre({
      examen: { typeExamen: 'adulte', examenId: 12 },
    });
    await user.selectOptions(
      screen.getByLabelText('Profil prévenu'),
      'medecin',
    );
    await user.type(screen.getByLabelText('Message'), 'Voir cet examen');
    await user.click(
      screen.getByRole('button', { name: 'Envoyer le signalement' }),
    );

    await waitFor(() =>
      expect(
        useNotifications
          .getState()
          .notifications.some((n) =>
            n.message?.includes('que les examens que vous avez saisis'),
          ),
      ).toBe(true),
    );
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
