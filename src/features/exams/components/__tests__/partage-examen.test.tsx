import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';

import { PartageExamen } from '../partage-examen';

const routeur = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => routeur }));

const LIEN = {
  token: 'jeton',
  url: 'https://exemple.test/dossier/jeton',
  kind: 'exam_adult',
  expires_at: '2026-07-06T10:00:00Z',
  revoked: false,
  access_count: 0,
  max_access: null,
  created_at: '2026-07-04T10:00:00Z',
};
const RETOUR = '/exams/adult/42?section=conclusion';

function ouvrir(
  props: Partial<React.ComponentProps<typeof PartageExamen>> = {},
  reponse: object = LIEN,
  statut = 201,
) {
  const envois: Record<string, unknown>[] = [];
  server.use(
    http.post(`${env.API_URL}/share/create/`, async ({ request }) => {
      envois.push((await request.json()) as Record<string, unknown>);
      return HttpResponse.json(reponse, { status: statut });
    }),
  );
  render(
    <PartageExamen
      type="adulte"
      examId={42}
      examen="Fictif Essai, examen du 04/07/2026"
      telephone="+221771234567"
      conclusionAValider={false}
      retourHref={RETOUR}
      {...props}
    />,
    { wrapper: QueryWrapper },
  );
  return envois;
}
const clic = async (nom: string) =>
  userEvent.click(await screen.findByRole('button', { name: nom }));

beforeEach(() => vi.clearAllMocks());

describe('partager un examen', () => {
  test('dossier complet, 48 h et téléphone du dossier par défaut', async () => {
    const envois = ouvrir();
    expect(screen.getByLabelText('Téléphone WhatsApp')).toHaveValue(
      '+221 77 123 45 67',
    );
    expect(screen.getByText(/^Jusqu'au \d{2}\/\d{2}\/\d{4} à/)).toBeVisible();
    await clic('Créer le lien');
    expect(await screen.findByLabelText('Lien créé')).toHaveValue(LIEN.url);
    expect(envois).toEqual([
      {
        exam_type: 'adulte',
        exam_id: 42,
        document: 'dossier',
        ttl_hours: 48,
        to_phone: '+221771234567',
        notify: true,
      },
    ]);
    expect(screen.getByText('Consultations sans limite')).toBeInTheDocument();
  });

  test('conclusion seule, durée et nombre de consultations choisis', async () => {
    const envois = ouvrir({}, { ...LIEN, max_access: 3 });
    await userEvent.click(
      screen.getByRole('radio', { name: /Conclusion seule/ }),
    );
    await userEvent.clear(screen.getByLabelText('Valable pendant (heures)'));
    await userEvent.type(
      screen.getByLabelText('Valable pendant (heures)'),
      '24',
    );
    await userEvent.type(
      screen.getByLabelText('Consultations au plus (facultatif)'),
      '3',
    );
    await clic('Créer le lien');
    expect(
      await screen.findByText('3 consultations au plus'),
    ).toBeInTheDocument();
    expect(envois[0]).toMatchObject({
      document: 'conclusion',
      ttl_hours: 24,
      max_access: 3,
    });
  });

  test('décocher l’envoi masque et vide les destinataires', async () => {
    const envois = ouvrir();
    await userEvent.type(
      screen.getByLabelText('Courriel (facultatif)'),
      'nom@exemple.sn',
    );
    await userEvent.click(
      screen.getByRole('checkbox', { name: /Envoyer le lien au patient/ }),
    );
    expect(
      screen.queryByLabelText('Téléphone WhatsApp'),
    ).not.toBeInTheDocument();
    await clic('Créer le lien');
    expect(await screen.findByText('Non envoyé')).toBeInTheDocument();
    expect(envois[0]).toMatchObject({ notify: false });
    expect(envois[0]).not.toHaveProperty('to_phone');
    expect(envois[0]).not.toHaveProperty('to_email');
  });

  test('l’envoi en file se dit « en cours », jamais reçu', async () => {
    ouvrir(
      {},
      { ...LIEN, notification: { whatsapp: 'en_file', email: 'echec' } },
    );
    await clic('Créer le lien');
    expect(
      await screen.findByText('WhatsApp : envoi en cours'),
    ).toBeInTheDocument();
    expect(screen.getByText("Courriel : échec de l'envoi")).toBeInTheDocument();
  });

  test.each([
    ['Valable pendant (heures)', '0', 'Entre 1 et 8760 heures (un an).'],
    ['Valable pendant (heures)', '9000', 'Entre 1 et 8760 heures (un an).'],
    [
      'Consultations au plus (facultatif)',
      '0',
      'Un nombre entier, au moins 1, ou vide.',
    ],
    ['Courriel (facultatif)', 'nom@', /Adresse incomplète/],
  ])('%s « %s » est refusé à l’écran', async (champ, valeur, message) => {
    const envois = ouvrir();
    await userEvent.clear(screen.getByLabelText(champ));
    await userEvent.type(screen.getByLabelText(champ), valeur);
    await clic('Créer le lien');
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(envois).toEqual([]);
  });

  test('un numéro sans indicatif est refusé', async () => {
    const envois = ouvrir({ telephone: null });
    const champ = screen.getByLabelText('Téléphone WhatsApp');
    await userEvent.clear(champ);
    await userEvent.type(champ, '775726004');
    await clic('Créer le lien');
    expect(await screen.findByText(/indiquez l'indicatif/)).toBeInTheDocument();
    expect(envois).toEqual([]);
  });

  test('un téléphone de dossier sans indicatif n’est pas prérempli', async () => {
    const envois = ouvrir({ telephone: '771234567' });
    await clic('Créer le lien');
    await screen.findByLabelText('Lien créé');
    expect(envois[0]).not.toHaveProperty('to_phone');
  });

  test('une conclusion non validée ne se partage pas', () => {
    ouvrir({ conclusionAValider: true });
    expect(
      screen.getByRole('radio', { name: /Conclusion seule/ }),
    ).toBeDisabled();
  });

  test('l’erreur de l’API s’affiche dans la page', async () => {
    ouvrir({}, { detail: 'Examen introuvable.' }, 404);
    await clic('Créer le lien');
    expect(await screen.findByText('Examen introuvable.')).toBeInTheDocument();
  });

  test('fermer sans copier prévient d’abord', async () => {
    ouvrir();
    await clic('Créer le lien');
    await clic('Terminé');
    expect(screen.getByText(/n'a pas été copié/)).toBeInTheDocument();
    expect(routeur.push).not.toHaveBeenCalled();
    expect(useGardeNavigationStore.getState().resteUneSaisie()).toBe(true);
    await clic('Fermer quand même');
    expect(routeur.push).toHaveBeenCalledWith(RETOUR);
  });

  test('une fois copié, on ferme sans avertissement', async () => {
    const user = userEvent.setup();
    ouvrir();
    await user.click(screen.getByRole('button', { name: 'Créer le lien' }));
    await user.click(
      await screen.findByRole('button', { name: 'Copier le lien' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Copié' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(useGardeNavigationStore.getState().resteUneSaisie()).toBe(false),
    );
    await user.click(screen.getByRole('button', { name: 'Terminé' }));
    expect(routeur.push).toHaveBeenCalledWith(RETOUR);
  });
});
