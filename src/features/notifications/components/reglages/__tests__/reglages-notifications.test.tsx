import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { EnvoiRegles } from '@/features/notifications/types/regles';
import { mockRegles } from '@/testing/mocks/handlers/centre-notifications';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent, within } from '@/testing/test-utils';

import { ReglagesNotifications } from '../reglages-notifications';

const REGLES = `${env.API_URL}/notifications/regles/`;
const enPanne = () => new HttpResponse(null, { status: 500 });

const afficher = async () => {
  rtlRender(
    <QueryWrapper>
      <ReglagesNotifications />
      <a href="/patients">Patients</a>
    </QueryWrapper>,
  );
  await screen.findByRole('heading', { name: 'Notifications' });
};

const enregistrer = () => screen.getByRole('button', { name: 'Enregistrer' });

let recus: EnvoiRegles[];
beforeEach(() => {
  recus = [];
  server.use(
    http.patch(REGLES, async ({ request }) => {
      recus.push((await request.json()) as EnvoiRegles);
      return HttpResponse.json(mockRegles);
    }),
  );
});

describe('lecture', () => {
  test('montre les groupes et les règles', async () => {
    await afficher();

    expect(
      screen.getByRole('region', { name: 'Équipe du centre' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Demande reçue' })).toBeChecked();
    expect(enregistrer()).toBeDisabled();
  });

  test('une règle indisponible reste fermée et dit pourquoi', async () => {
    await afficher();

    const interrupteur = screen.getByRole('switch', {
      name: 'Inscription confirmée',
    });

    expect(interrupteur).toBeDisabled();
    expect(interrupteur).not.toBeChecked();
    expect(interrupteur).toHaveAccessibleDescription(
      'Le modèle de message WhatsApp n’est pas encore déclaré.',
    );
  });

  test('un échec de lecture se dit et se réessaie', async () => {
    server.use(http.get(REGLES, enPanne, { once: true }));
    rtlRender(
      <QueryWrapper>
        <ReglagesNotifications />
      </QueryWrapper>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Les réglages n’ont pas pu être chargés.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await screen.findByRole('switch', { name: 'Demande reçue' });
  });
});

describe('enregistrement', () => {
  test('rien ne part avant « Enregistrer », puis seulement ce qui a changé', async () => {
    await afficher();

    await userEvent.click(
      screen.getByRole('switch', { name: 'Demande reçue' }),
    );
    await userEvent.selectOptions(
      screen.getByLabelText('Moment : Rappel la veille'),
      'veille_18h',
    );
    await userEvent.click(
      within(
        screen.getByRole('group', { name: 'Canaux : Rappel la veille' }),
      ).getByRole('button', { name: 'E-mail' }),
    );
    await userEvent.click(
      screen.getByRole('checkbox', { name: /Essayer l’e-mail/ }),
    );

    expect(recus).toEqual([]);
    expect(
      screen.getByText('Modifications non enregistrées'),
    ).toBeInTheDocument();

    await userEvent.click(enregistrer());

    await screen.findByText('Réglages enregistrés');
    expect(recus).toEqual([
      {
        regles: [
          { type: 'rdv_demande', active: false },
          {
            type: 'rdv_rappel_veille',
            canaux: ['whatsapp'],
            moment: 'veille_18h',
          },
        ],
        secours: { essayer_email: false },
      },
    ]);
  });

  test('revenir au réglage d’origine annule la modification', async () => {
    await afficher();
    const interrupteur = screen.getByRole('switch', { name: 'Demande reçue' });

    await userEvent.click(interrupteur);
    await userEvent.click(interrupteur);

    expect(enregistrer()).toBeDisabled();
  });

  test('une règle active sans canal ne s’enregistre pas', async () => {
    await afficher();
    const canaux = within(
      screen.getByRole('group', { name: 'Canaux : Demande reçue' }),
    );

    await userEvent.click(canaux.getByRole('button', { name: 'WhatsApp' }));
    await userEvent.click(canaux.getByRole('button', { name: 'E-mail' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choisissez au moins un canal.',
    );
    expect(enregistrer()).toBeDisabled();
  });

  test('un refus du serveur s’affiche et garde la saisie', async () => {
    server.use(
      http.patch(REGLES, () =>
        HttpResponse.json(
          { message: 'Ce moment n’existe pas.' },
          { status: 400 },
        ),
      ),
    );
    await afficher();
    await userEvent.click(
      screen.getByRole('switch', { name: 'Demande reçue' }),
    );

    await userEvent.click(enregistrer());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ce moment n’existe pas.',
    );
    expect(
      screen.getByRole('switch', { name: 'Demande reçue' }),
    ).not.toBeChecked();
    expect(enregistrer()).toBeEnabled();
  });
});

describe('destinataires', () => {
  const ouvrir = (libelle: string) =>
    userEvent.click(
      screen.getByRole('button', {
        name: `Changer qui est prévenu : ${libelle}`,
      }),
    );

  test('passe d’une personne à une autre', async () => {
    await afficher();
    await ouvrir('Journée annulée');

    await userEvent.click(
      screen.getByRole('button', { name: 'Retirer Agent Un' }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choisissez une permission ou au moins une personne.',
    );
    await userEvent.type(screen.getByLabelText('Ajouter une personne'), 'deux');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Agent Deux' }),
    );
    expect(screen.getByText('1 personne choisie')).toBeInTheDocument();
    await userEvent.click(enregistrer());

    await vi.waitFor(() =>
      expect(recus).toEqual([
        { regles: [{ type: 'equipe_journee_annulee', personnes: [6] }] },
      ]),
    );
  });

  test('une permission s’ajoute aux personnes choisies, sans les effacer', async () => {
    await afficher();
    await ouvrir('Journée annulée');

    await userEvent.selectOptions(
      screen.getByLabelText('Tous ceux qui ont une permission'),
      'events.manage',
    );

    expect(
      screen.getByText('gérer les journées, 1 personne choisie'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Retirer Agent Un' }),
    ).toBeVisible();
    await userEvent.click(enregistrer());

    await vi.waitFor(() =>
      expect(recus).toEqual([
        {
          regles: [
            { type: 'equipe_journee_annulee', permission: 'events.manage' },
          ],
        },
      ]),
    );
  });

  test('ajouter une personne garde la permission déjà choisie', async () => {
    await afficher();
    await ouvrir('Journée annulée');
    await userEvent.selectOptions(
      screen.getByLabelText('Tous ceux qui ont une permission'),
      'events.manage',
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Agent Deux' }),
    );

    expect(
      screen.getByText('gérer les journées, 2 personnes choisies'),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Tous ceux qui ont une permission'),
    ).toHaveValue('events.manage');
  });

  test('la recherche de personnes dit son échec, puis qu’il n’y a personne', async () => {
    server.use(
      http.get(`${env.API_URL}/notifications/personnes/`, enPanne, {
        once: true,
      }),
    );
    await afficher();
    await ouvrir('Journée annulée');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'n’a pas pu être chargée',
    );
    await userEvent.type(screen.getByLabelText('Ajouter une personne'), 'zzz');

    await screen.findByText('Personne d’autre à ce nom.');
  });
});

describe('quitter la page', () => {
  test('prévient tant qu’il reste une modification', async () => {
    await afficher();
    await userEvent.click(
      screen.getByRole('switch', { name: 'Demande reçue' }),
    );

    await userEvent.click(screen.getByRole('link', { name: 'Patients' }));

    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'Des réglages de notification ne sont pas enregistrés.',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Rester sur la page' }),
    );
    expect(screen.getByText('Modifications non enregistrées')).toBeVisible();
  });
});
