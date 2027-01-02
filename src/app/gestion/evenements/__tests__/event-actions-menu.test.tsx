import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { EventActions } from '@/app/gestion/evenements/event-actions-menu';
import { env } from '@/config/env';
import type { EventStaff } from '@/features/events/types/schemas';
import type { Role } from '@/lib/authorization';
import { mockStaffEvents } from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';
import { aujourdhui, plusJours } from '@/utils/dates-fr';

vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));

const JOUR = aujourdhui();
const evenement = (partiel: Partial<EventStaff>): EventStaff => ({
  ...mockStaffEvents[0],
  titre: 'Thiès',
  date_event: plusJours(JOUR, 30),
  capacite_max: 50,
  places_restantes: 50,
  ...partiel,
});

let gestes: { methode: string; route: string; corps: string }[];
let inscrits: number;

beforeEach(() => {
  seConnecter('STAFF');
  gestes = [];
  inscrits = 0;
  const noter = async ({ request }: { request: Request }) => {
    gestes.push({
      methode: request.method,
      route: new URL(request.url).pathname.split('/events/')[1],
      corps: await request.text(),
    });
    return HttpResponse.json({ inscriptions_remises: 29 });
  };
  server.use(
    http.get(`${env.API_URL}/events/:id/statistiques/`, () =>
      HttpResponse.json({
        inscrits,
        presents: 0,
        absents: 0,
        annules: 0,
        total: inscrits,
        taux_presence: 0,
      }),
    ),
    http.patch(`${env.API_URL}/events/:id/:geste/`, noter),
    http.delete(`${env.API_URL}/events/:id/supprimer/`, noter),
  );
});

/** Entrées du menu « … », ou `null` s'il n'existe pas. */
async function menuDe(event: EventStaff, role: Role = 'STAFF') {
  seConnecter(role);
  const user = rendrePage(<EventActions event={event} />);
  // Le super-utilisateur reçoit « Rétablir » et « Rouvrir » avec ses droits.
  const bouton =
    role === 'SUPERUSER'
      ? await screen.findByRole('button', { name: /^Autres actions/ })
      : screen.queryByRole('button', { name: /^Autres actions/ });
  if (!bouton) return { user, entrees: null };
  await user.click(bouton);
  const entrees = (await screen.findAllByRole('menuitem')).map(
    (e) => e.textContent,
  );
  return { user, entrees };
}

describe('ce que propose chaque état', () => {
  test('planifié sans inscrit : modifier, supprimer, annuler', async () => {
    const { entrees } = await menuDe(evenement({}));
    expect(entrees).toEqual(['Modifier', 'Supprimer', "Annuler l'événement"]);
    expect(
      screen.getByRole('link', { name: 'Inscrits : Thiès' }),
    ).toHaveAttribute('href', '/gestion/evenements/1/inscriptions');
  });

  test('planifié avec des inscrits : on ne le supprime plus', async () => {
    const { entrees } = await menuDe(evenement({ places_restantes: 49 }));
    expect(entrees).toEqual(['Modifier', "Annuler l'événement"]);
  });

  test('brouillon : on le continue', async () => {
    rendrePage(
      <EventActions event={evenement({ publication: 'brouillon' })} />,
    );
    expect(
      screen.getByRole('link', { name: 'Continuer le brouillon Thiès' }),
    ).toHaveAttribute('href', '/gestion/evenements/1/modifier');
    expect(
      screen.queryByRole('link', { name: /Inscrits/ }),
    ).not.toBeInTheDocument();
  });

  test('en cours : pointer, clôturer ou annuler', async () => {
    const { entrees } = await menuDe(evenement({ statut: 'en_cours' }));
    expect(entrees).toEqual(['Clôturer', "Annuler l'événement"]);
    expect(
      screen.getByRole('link', { name: 'Pointer : Thiès' }),
    ).toHaveAttribute('href', '/gestion/evenements/1/inscriptions');
  });

  test.each(['termine', 'annule'] as const)(
    "%s : l'accueil n'a plus de geste — le serveur les refuserait",
    async (statut) => {
      const { entrees } = await menuDe(evenement({ statut }));
      expect(entrees).toBeNull();
    },
  );

  test('le super-utilisateur rétablit un événement annulé', async () => {
    const { entrees } = await menuDe(
      evenement({ statut: 'annule' }),
      'SUPERUSER',
    );
    expect(entrees).toEqual(["Rétablir l'événement"]);
  });

  test('il rouvre un événement terminé, jusqu’au dernier jour compris', async () => {
    const { entrees } = await menuDe(
      evenement({
        statut: 'termine',
        date_event: plusJours(JOUR, -1),
        date_fin: JOUR,
      }),
      'SUPERUSER',
    );
    expect(entrees).toEqual(['Rouvrir']);
  });

  test('le jour passé, les absents sont réels : plus de réouverture', async () => {
    seConnecter('SUPERUSER');
    rendrePage(
      <>
        <EventActions
          event={evenement({
            statut: 'termine',
            date_event: plusJours(JOUR, -1),
          })}
        />
        <EventActions
          event={evenement({ statut: 'annule', titre: 'Témoin' })}
        />
      </>,
    );
    // Le témoin prouve que les droits sont arrivés.
    await screen.findByRole('button', { name: 'Autres actions pour Témoin' });
    expect(
      screen.queryByRole('button', { name: 'Autres actions pour Thiès' }),
    ).not.toBeInTheDocument();
  });
});

describe('chaque geste se confirme', () => {
  const ouvrir = async (
    event: EventStaff,
    entree: string,
    role: Role = 'STAFF',
  ) => {
    const { user } = await menuDe(event, role);
    await user.click(screen.getByRole('menuitem', { name: entree }));
    return { user, question: await screen.findByRole('alertdialog') };
  };

  test.each([
    [
      'annuler',
      evenement({}),
      "Annuler l'événement",
      "Annuler l'événement",
      'STAFF',
      /les inscrits prévenus/,
    ],
    [
      'terminer',
      evenement({ statut: 'en_cours' }),
      'Clôturer',
      'Clôturer',
      'STAFF',
      /passeront « Absent »/,
    ],
    [
      'retablir',
      evenement({ statut: 'annule' }),
      "Rétablir l'événement",
      'Rétablir',
      'SUPERUSER',
      /prévenus qu'il est maintenu/,
    ],
    [
      'rouvrir',
      evenement({ statut: 'termine' }),
      'Rouvrir',
      'Rouvrir',
      'SUPERUSER',
      /repassent « Inscrit »/,
    ],
  ] as const)(
    '%s ne part qu’après la confirmation, sans raison inutile',
    async (route, event, entree, bouton, role, texte) => {
      const { user, question } = await ouvrir(event, entree, role);
      expect(question).toHaveTextContent('« Thiès »');
      expect(question).toHaveTextContent(texte);
      expect(within(question).queryByRole('textbox')).not.toBeInTheDocument();
      expect(gestes).toEqual([]);

      await user.click(within(question).getByRole('button', { name: bouton }));
      await waitFor(() =>
        expect(gestes).toEqual([
          { methode: 'PATCH', route: `1/${route}/`, corps: '' },
        ]),
      );
      await waitFor(() =>
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
      );
    },
  );

  test('renoncer ne touche à rien', async () => {
    const { user, question } = await ouvrir(
      evenement({}),
      "Annuler l'événement",
    );
    await user.click(
      within(question).getByRole('button', { name: 'Non, garder' }),
    );
    expect(gestes).toEqual([]);
  });

  test('supprimer un événement sans inscrit', async () => {
    const { user, question } = await ouvrir(evenement({}), 'Supprimer');
    expect(
      await within(question).findByText(
        'Personne n’est inscrit pour l’instant.',
      ),
    ).toBeInTheDocument();
    await user.click(
      within(question).getByRole('button', { name: 'Supprimer' }),
    );
    await waitFor(() =>
      expect(gestes).toEqual([
        { methode: 'DELETE', route: '1/supprimer/', corps: '' },
      ]),
    );
  });

  test('sans limite de places, la fenêtre compte et bloque la suppression', async () => {
    inscrits = 3;
    const { question } = await ouvrir(
      evenement({ capacite_max: null, places_restantes: null }),
      'Supprimer',
    );
    expect(await within(question).findByRole('alert')).toHaveTextContent(
      /annulez-le plutôt/,
    );
    expect(
      within(question).getByRole('button', { name: 'Supprimer' }),
    ).toBeDisabled();
  });
});
