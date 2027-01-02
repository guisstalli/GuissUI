import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { fireEvent, screen, waitFor } from '@/testing/test-utils';

import ReglagesAgendaPage from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const URL_CONFIG = `${env.API_URL}/rendez-vous/config`;
const CONFIG = {
  slot_duration: 30,
  heure_debut: '09:00:00',
  heure_fin: '18:30:00',
  capacite_par_slot: 1,
  buffer_avance_heures: 1,
  reschedule_limit: 3,
  reschedule_token_ttl_minutes: 5,
  buffer_inter_slots: 0,
  max_rdv_par_jour: 0,
  lundi: true,
  mardi: false,
  mercredi: false,
  jeudi: false,
  vendredi: false,
  samedi: false,
  dimanche: false,
};
const RAPPELS = {
  rappel_j1_actif: true,
  rappel_j1_heure: '09:00:00',
  rappel_h2_actif: false,
  canal: 'both',
  message_template: 'Ancien message',
};

let envois: { route: string; corps: unknown }[];
let joursFermes: { id: number; date: string; motif: string }[];

beforeEach(() => {
  seConnecter('ADMIN');
  envois = [];
  joursFermes = [{ id: 7, date: '2026-12-25', motif: 'Noël' }];
  const noter =
    (route: string, reponse: object = {}) =>
    async ({ request }: { request: Request }) => {
      const texte = await request.text();
      envois.push({ route, corps: texte ? JSON.parse(texte) : undefined });
      return HttpResponse.json(reponse);
    };
  server.use(
    http.get(`${URL_CONFIG}/`, () => HttpResponse.json(CONFIG)),
    http.get(`${URL_CONFIG}/rappels/`, () => HttpResponse.json(RAPPELS)),
    http.put(`${URL_CONFIG}/update/`, noter('config', CONFIG)),
    http.put(`${URL_CONFIG}/rappels/`, noter('rappels', RAPPELS)),
    http.get(`${env.API_URL}/rendez-vous/jours-fermes/`, () =>
      HttpResponse.json(joursFermes),
    ),
    http.post(
      `${env.API_URL}/rendez-vous/jours-fermes/create/`,
      noter('fermer'),
    ),
    http.delete(`${env.API_URL}/rendez-vous/jours-fermes/7/`, noter('rouvrir')),
  );
});

const enregistrer = () => screen.findByRole('button', { name: 'Enregistrer' });

describe('qui modifie', () => {
  test.each(['DOCTEUR', 'STAFF'] as const)(
    '%s lit les réglages, champs bloqués et sans bouton',
    async (role) => {
      seConnecter(role);
      rendrePage(<ReglagesAgendaPage />);

      expect(await screen.findByLabelText("Heure d'ouverture")).toBeDisabled();
      expect(screen.getByLabelText("Heure d'ouverture")).toHaveValue('09:00');
      expect(screen.getByRole('button', { name: /^Lundi/ })).toBeDisabled();
      expect(
        screen.getByRole('checkbox', { name: 'La veille du rendez-vous' }),
      ).toBeDisabled();
      expect(screen.getByText(/^Consultation seule/)).toBeInTheDocument();
      expect(await screen.findByText('Noël')).toBeInTheDocument();
      for (const name of ['Enregistrer', /^Retirer/, 'Fermer ce jour']) {
        expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
      }
    },
  );

  test.each(['ADMIN', 'SUPERUSER'] as const)('%s modifie', async (role) => {
    seConnecter(role);
    rendrePage(<ReglagesAgendaPage />);
    expect(await enregistrer()).toBeEnabled();
    expect(screen.getByLabelText("Heure d'ouverture")).toBeEnabled();
    expect(screen.queryByText(/^Consultation seule/)).not.toBeInTheDocument();
  });
});

test('un échec de lecture ne montre pas un formulaire vide', async () => {
  server.use(
    http.get(`${URL_CONFIG}/`, () => HttpResponse.json({}, { status: 500 })),
  );
  rendrePage(<ReglagesAgendaPage />);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    /n'ont pas pu être chargés/,
  );
});

describe('enregistrer', () => {
  test('les jours disent Ouvert ou Fermé ; seuls les horaires partent', async () => {
    const user = rendrePage(<ReglagesAgendaPage />);
    await enregistrer();

    const mardi = screen.getByRole('button', { name: /^Mardi Fermé/ });
    await user.click(mardi);
    expect(mardi).toHaveAccessibleName(/^Mardi Ouvert/);
    fireEvent.change(screen.getByLabelText('Heure de fermeture'), {
      target: { value: '17:00' },
    });
    await user.click(await enregistrer());

    await waitFor(() => expect(envois).toHaveLength(1));
    expect(envois[0]).toEqual({
      route: 'config',
      corps: {
        ...CONFIG,
        heure_debut: '09:00',
        heure_fin: '17:00',
        mardi: true,
      },
    });
  });

  test('les rappels partent seuls, sans toucher au message', async () => {
    const user = rendrePage(<ReglagesAgendaPage />);
    await enregistrer();

    await user.click(
      screen.getByRole('checkbox', { name: '2 heures avant le rendez-vous' }),
    );
    await user.selectOptions(screen.getByLabelText('Envoyé par'), 'WhatsApp');
    await user.click(await enregistrer());

    await waitFor(() =>
      expect(envois).toEqual([
        {
          route: 'rappels',
          corps: {
            rappel_j1_actif: true,
            rappel_j1_heure: '09:00',
            rappel_h2_actif: true,
            canal: 'whatsapp',
          },
        },
      ]),
    );
  });

  test('refuse une fermeture avant l’ouverture, sans rien envoyer', async () => {
    const user = rendrePage(<ReglagesAgendaPage />);
    await enregistrer();
    fireEvent.change(screen.getByLabelText('Heure de fermeture'), {
      target: { value: '08:00' },
    });
    await user.click(await enregistrer());

    expect(
      await screen.findByText("La fermeture doit être après l'ouverture."),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Corrigez les valeurs en rouge.'),
    ).toBeInTheDocument();
    expect(envois).toEqual([]);
  });

  test('refuse de fermer tous les jours', async () => {
    const user = rendrePage(<ReglagesAgendaPage />);
    await enregistrer();
    await user.click(screen.getByRole('button', { name: /^Lundi/ }));
    await user.click(await enregistrer());
    expect(
      await screen.findByText("Gardez au moins un jour d'ouverture."),
    ).toBeInTheDocument();
    expect(envois).toEqual([]);
  });

  test('une valeur refusée dans la partie repliée l’ouvre', async () => {
    const user = rendrePage(<ReglagesAgendaPage />);
    await enregistrer();
    const plus = screen.getByRole('button', { name: /^Plus de réglages/ });
    expect(plus).toHaveAttribute('aria-expanded', 'false');

    await user.click(plus);
    const pause = screen.getByLabelText(/^Pause entre deux/);
    await user.clear(pause);
    await user.type(pause, '90');
    await user.click(plus);
    await user.click(await enregistrer());

    expect(await screen.findByText('Entre 0 et 60.')).toBeInTheDocument();
    expect(plus).toHaveAttribute('aria-expanded', 'true');
    expect(envois).toEqual([]);
  });
});

describe('jours fermés', () => {
  test('ajouter puis retirer part aussitôt', async () => {
    const user = rendrePage(<ReglagesAgendaPage />);
    await screen.findByText('Noël');

    fireEvent.change(screen.getByLabelText('Date fermée'), {
      target: { value: '2027-01-01' },
    });
    await user.type(screen.getByLabelText('Motif (facultatif)'), 'Nouvel an');
    await user.click(screen.getByRole('button', { name: 'Fermer ce jour' }));
    await waitFor(() =>
      expect(envois).toEqual([
        { route: 'fermer', corps: { date: '2027-01-01', motif: 'Nouvel an' } },
      ]),
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Retirer la fermeture du vendredi 25 décembre 2026',
      }),
    );
    await waitFor(() => expect(envois.at(-1)?.route).toBe('rouvrir'));
  });

  test('refuse une date absente ou déjà fermée', async () => {
    const user = rendrePage(<ReglagesAgendaPage />);
    await screen.findByText('Noël');
    const ajouter = screen.getByRole('button', { name: 'Fermer ce jour' });

    await user.click(ajouter);
    expect(screen.getByText('Indiquez la date à fermer.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Date fermée'), {
      target: { value: '2026-12-25' },
    });
    await user.click(ajouter);
    expect(
      screen.getByText('Cette date est déjà marquée comme fermée.'),
    ).toBeInTheDocument();
    expect(envois).toEqual([]);
  });
});
