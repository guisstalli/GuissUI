import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { EventActions } from '@/app/gestion/evenements/event-actions-menu';
import { env } from '@/config/env';
import type { EventStaff } from '@/features/events/types/schemas';
import type { MyCapabilities } from '@/lib/capabilities';
import {
  eventsHandlers,
  mockStaffEvents,
} from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import { rtlRender, screen, userEvent, waitFor } from '@/testing/test-utils';

vi.mock('next-auth/react', async () => {
  const actual =
    await vi.importActual<typeof import('next-auth/react')>('next-auth/react');
  return {
    ...actual,
    getSession: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
  };
});

const evenement = (statut: EventStaff['statut']): EventStaff => ({
  ...mockStaffEvents[0],
  statut,
});

beforeEach(() => server.use(...eventsHandlers));

/**
 * Le cache des capacités est prérempli : sans ça, l'absence du bouton pourrait
 * venir d'une requête pas encore revenue, et le test passerait pour une
 * mauvaise raison.
 */
function rendre(
  event: EventStaff,
  { capabilities = [], is_superuser = false }: Partial<MyCapabilities> = {},
) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  client.setQueryData<MyCapabilities>(['my-capabilities'], {
    capabilities,
    is_superuser,
  });
  rtlRender(
    <QueryClientProvider client={client}>
      <EventActions event={event} />
    </QueryClientProvider>,
  );
}

async function ouvrirLeMenu() {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  await user.click(screen.getByRole('button', { name: /Autres actions/ }));
  // Le menu est bien ouvert : l'absence d'une entrée ne vient pas d'un menu fermé.
  await screen.findByText('Page publique');
  return user;
}

/**
 * Le 14/09/2026, l'événement « Mairie Thiès Nord » a été annulé par erreur, et
 * rien dans l'interface ne permettait de revenir en arrière : il a fallu
 * corriger en base de production.
 */
describe('Rétablir un événement annulé', () => {
  test('un administrateur rétablit un événement annulé', async () => {
    let retabli: string | undefined;
    server.use(
      http.patch(`${env.API_URL}/events/:id/retablir/`, ({ params }) => {
        retabli = String(params.id);
        return HttpResponse.json({ ...evenement('planifie') });
      }),
    );
    rendre(evenement('annule'), { capabilities: ['config.manage'] });

    const user = await ouvrirLeMenu();
    await user.click(screen.getByText(/Rétablir l.événement/));

    await waitFor(() => expect(retabli).toBe(String(mockStaffEvents[0].id)));
  });

  test('le staff ne voit pas le bouton — le serveur le refuserait', async () => {
    rendre(evenement('annule'), { capabilities: ['events.manage'] });

    await ouvrirLeMenu();

    expect(screen.queryByText(/Rétablir l.événement/)).not.toBeInTheDocument();
  });

  test('un super-utilisateur voit le bouton sans capacité explicite', async () => {
    rendre(evenement('annule'), { is_superuser: true });

    await ouvrirLeMenu();

    expect(screen.getByText(/Rétablir l.événement/)).toBeInTheDocument();
  });

  test('un événement planifié ne propose pas le rétablissement, mais l’annulation', async () => {
    rendre(evenement('planifie'), { capabilities: ['config.manage'] });

    await ouvrirLeMenu();

    expect(screen.queryByText(/Rétablir l.événement/)).not.toBeInTheDocument();
    expect(screen.getByText(/Annuler l.événement/)).toBeInTheDocument();
  });

  test('un événement annulé ne propose plus de l’annuler', async () => {
    rendre(evenement('annule'), { capabilities: ['config.manage'] });

    await ouvrirLeMenu();

    expect(screen.queryByText(/Annuler l.événement/)).not.toBeInTheDocument();
  });
});

/**
 * Le 16/09/2026, « Mairie Thiès Nord », prévu le lendemain, a été clôturé : ses
 * 29 inscrits ont été marqués absents, et la clôture était irréversible depuis
 * l'interface.
 */
describe('Rouvrir un événement terminé', () => {
  test('un administrateur rouvre un événement terminé', async () => {
    let rouvert: string | undefined;
    server.use(
      http.patch(`${env.API_URL}/events/:id/rouvrir/`, ({ params }) => {
        rouvert = String(params.id);
        return HttpResponse.json({
          ...evenement('planifie'),
          inscriptions_remises: 29,
        });
      }),
    );
    rendre(evenement('termine'), { capabilities: ['config.manage'] });

    const user = await ouvrirLeMenu();
    await user.click(screen.getByText(/Rouvrir l.événement/));

    await waitFor(() => expect(rouvert).toBe(String(mockStaffEvents[0].id)));
  });

  test('le staff ne voit pas la réouverture — le serveur la refuserait', async () => {
    rendre(evenement('termine'), { capabilities: ['events.manage'] });

    await ouvrirLeMenu();

    expect(screen.queryByText(/Rouvrir l.événement/)).not.toBeInTheDocument();
  });

  test('un événement en cours ne propose pas la réouverture', async () => {
    rendre(evenement('en_cours'), { capabilities: ['config.manage'] });

    await ouvrirLeMenu();

    expect(screen.queryByText(/Rouvrir l.événement/)).not.toBeInTheDocument();
  });
});

describe('Clôturer un événement', () => {
  test('demande confirmation avant de marquer les inscrits absents', async () => {
    let cloture = false;
    server.use(
      http.patch(`${env.API_URL}/events/:id/terminer/`, () => {
        cloture = true;
        return HttpResponse.json({ ...evenement('termine') });
      }),
    );
    rendre(evenement('en_cours'));
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    await user.click(screen.getByRole('button', { name: /^Clôturer$/ }));

    expect(await screen.findByText(/marqués absents/)).toBeInTheDocument();
    expect(cloture).toBe(false);

    await user.click(
      screen.getByRole('button', { name: /Clôturer l.événement/ }),
    );

    await waitFor(() => expect(cloture).toBe(true));
  });
});

describe('Annuler un événement', () => {
  const suivreAnnulation = () => {
    const envois: unknown[] = [];
    server.use(
      http.patch(`${env.API_URL}/events/:id/annuler/`, async ({ request }) => {
        envois.push(await request.json());
        return HttpResponse.json({ ...evenement('annule') });
      }),
    );
    return envois;
  };

  test('dit combien d’inscrits sont concernés, et garde la raison pour l’équipe', async () => {
    const envois = suivreAnnulation();
    rendre(evenement('planifie'));
    const user = await ouvrirLeMenu();

    await user.click(screen.getByText(/Annuler l.événement/));

    expect(
      await screen.findByText(
        /Les inscrits recevront un message, ou passeront dans la liste « À appeler »/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Facultatif. Pour l’équipe : les inscrits ne la lisent pas.',
      ),
    ).toBeVisible();
    expect(
      await screen.findByText('2 inscrits sont concernés.'),
    ).toBeInTheDocument();
    const confirmer = screen.getByRole('button', {
      name: /Oui, annuler l.événement/,
    });
    expect(confirmer).toBeEnabled();

    await user.type(
      screen.getByLabelText('Raison de l’annulation'),
      '  Pluie annoncée ',
    );
    await user.click(confirmer);

    await waitFor(() => expect(envois).toEqual([{ raison: 'Pluie annoncée' }]));
  });

  test('la raison est facultative', async () => {
    const envois = suivreAnnulation();
    rendre(evenement('planifie'));
    const user = await ouvrirLeMenu();
    await user.click(screen.getByText(/Annuler l.événement/));
    await user.click(
      await screen.findByRole('button', { name: /Oui, annuler l.événement/ }),
    );
    await waitFor(() => expect(envois).toEqual([{ raison: '' }]));
  });

  test("renoncer ne touche pas à l'événement", async () => {
    const envois = suivreAnnulation();
    rendre(evenement('planifie'));
    const user = await ouvrirLeMenu();

    await user.click(screen.getByText(/Annuler l.événement/));
    await user.click(
      await screen.findByRole('button', { name: /Garder l.événement/ }),
    );

    await waitFor(() =>
      expect(
        screen.queryByText(/Les inscrits recevront un message/),
      ).not.toBeInTheDocument(),
    );
    expect(envois).toEqual([]);
  });
});

describe('Supprimer un événement', () => {
  test('demande confirmation en nommant l’événement', async () => {
    let supprime = false;
    server.use(
      http.delete(`${env.API_URL}/events/:id/supprimer/`, () => {
        supprime = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    rendre(evenement('planifie'));
    const user = await ouvrirLeMenu();

    await user.click(screen.getByText('Supprimer'));

    expect(
      await screen.findByRole('dialog', {
        name: `Supprimer « ${mockStaffEvents[0].titre} » ?`,
      }),
    ).toBeVisible();
    expect(supprime).toBe(false);

    await user.click(
      screen.getByRole('button', { name: /Supprimer l.événement/ }),
    );
    await waitFor(() => expect(supprime).toBe(true));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });
});

describe('Modifier un événement', () => {
  test('proposé tant que le dépistage n’a pas commencé', () => {
    rendre(evenement('planifie'));
    expect(screen.getByRole('link', { name: 'Modifier' })).toHaveAttribute(
      'href',
      '/gestion/evenements/1/modifier',
    );
  });

  test('absent ensuite', () => {
    rendre(evenement('en_cours'));
    expect(
      screen.queryByRole('link', { name: 'Modifier' }),
    ).not.toBeInTheDocument();
  });

  test('un brouillon se continue, et n’a pas encore de page publique', async () => {
    rendre({ ...evenement('planifie'), publication: 'brouillon' });
    expect(screen.getByRole('link', { name: 'Continuer' })).toBeVisible();

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: /Autres actions/ }));

    expect(
      await screen.findByRole('menuitem', { name: 'Démarrer' }),
    ).toBeVisible();
    expect(screen.queryByText('Page publique')).not.toBeInTheDocument();
  });
});

describe('Un événement absent du site', () => {
  const brouillon = (statut: EventStaff['statut']): EventStaff => ({
    ...evenement(statut),
    publication: 'brouillon',
  });

  const suivre = () => {
    const appels: string[] = [];
    server.use(
      http.patch(`${env.API_URL}/events/:id/demarrer/`, () => {
        appels.push('demarrer');
        return HttpResponse.json(brouillon('en_cours'));
      }),
      http.post(`${env.API_URL}/events/:id/publier/`, () => {
        appels.push('publier');
        return HttpResponse.json(evenement('planifie'));
      }),
    );
    return appels;
  };

  const demanderLeDemarrage = async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: /Autres actions/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Démarrer' }));
    expect(
      await screen.findByText(/Cet événement n’est pas visible sur le site/),
    ).toBeVisible();
    return user;
  };

  test('démarrer prévient, et propose de publier d’abord', async () => {
    const appels = suivre();
    rendre(brouillon('planifie'));
    const user = await demanderLeDemarrage();
    expect(appels).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Publier d’abord' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(appels).toEqual(['publier']);
  });

  test('démarrer sans publier reste possible', async () => {
    const appels = suivre();
    rendre(brouillon('planifie'));
    const user = await demanderLeDemarrage();
    await user.click(
      screen.getByRole('button', { name: 'Démarrer sans publier' }),
    );
    await waitFor(() => expect(appels).toEqual(['demarrer']));
  });

  test.each(['en_cours', 'termine', 'annule'] as const)(
    '%s : aucun lien vers une page publique qui n’existe pas',
    async (statut) => {
      rendre(brouillon(statut));
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      await user.click(screen.getByRole('button', { name: /Autres actions/ }));
      await screen.findByText('Dossier de campagne');
      expect(screen.queryByText('Page publique')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('menuitem', { name: 'Démarrer' }),
      ).not.toBeInTheDocument();
    },
  );
});
