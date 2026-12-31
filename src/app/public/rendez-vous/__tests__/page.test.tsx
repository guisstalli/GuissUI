import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CoquePublique } from '@/components/public/coque-publique/coque-publique';
import { env } from '@/config/env';
import { appointmentsHandlers } from '@/testing/mocks/handlers/appointments';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import {
  cleanup,
  rtlRender,
  screen,
  userEvent,
  waitFor,
} from '@/testing/test-utils';
import { plusJours } from '@/utils/dates-fr';

import AnnulerRendezVousPage from '../annuler/[token]/page';
import RendezVousPage from '../page';

type Utilisateur = ReturnType<typeof userEvent.setup>;
type Corps = Record<string, unknown>;

const DELAI = 20000;
const URL_SEMAINE = `${env.API_URL}/rendez-vous/disponibilites/semaine/`;
const URL_JOUR = `${env.API_URL}/rendez-vous/disponibilites/`;
const URL_RESERVER = `${env.API_URL}/rendez-vous/reserver/`;
const URL_CHANGER = `${env.API_URL}/rendez-vous/changer/:token/`;

/** Mercredi 6 janvier 2027 : la semaine affichée commence le lundi 4. */
const MAINTENANT = new Date('2027-01-06T08:00:00');

interface Semaine {
  libres?: number[];
  fermes?: number[];
  premiere?: { date: string; heure_debut: string } | null;
}

function servirSemaine({
  libres = [0, 0, 5, 0, 1, 0, 0],
  fermes = [5, 6],
  premiere = { date: '2027-01-08', heure_debut: '10:30:00' },
}: Semaine = {}) {
  const debuts: string[] = [];
  server.use(
    http.get(URL_SEMAINE, ({ request }) => {
      const debut = new URL(request.url).searchParams.get('debut')!;
      debuts.push(debut);
      return HttpResponse.json({
        debut,
        jours: libres.map((heures_libres, rang) => ({
          date: plusJours(debut, rang),
          ferme: fermes.includes(rang),
          heures_libres,
        })),
        premiere_libre: premiere,
      });
    }),
  );
  return debuts;
}

const servirHeures = (slots: string[]) =>
  server.use(
    http.get(URL_JOUR, ({ request }) =>
      HttpResponse.json({
        date: new URL(request.url).searchParams.get('date'),
        slots,
      }),
    ),
  );

function accepter() {
  const recus: Corps[] = [];
  server.use(
    http.post(URL_RESERVER, async ({ request }) => {
      const corps = (await request.json()) as Corps;
      recus.push(corps);
      return HttpResponse.json(
        {
          numero_rdv: `RDV-${recus.length}`,
          date: corps.date,
          heure_debut: corps.heure_debut,
          heure_fin: '11:00',
          statut: 'en_attente',
          token_annulation: `jeton-${recus.length}`,
        },
        { status: 201 },
      );
    }),
  );
  return recus;
}

function ouvrir() {
  rtlRender(
    <QueryWrapper>
      <CoquePublique rubrique="rendez-vous">
        <RendezVousPage />
      </CoquePublique>
    </QueryWrapper>,
  );
  return userEvent.setup();
}

const bouton = (name: RegExp | string) => screen.getByRole('button', { name });
const envoi = () => bouton('Demander ce rendez-vous');

/** Première visite, première heure libre, puis les coordonnées. */
async function remplir(user: Utilisateur) {
  await user.click(bouton(/^Première visite/));
  await user.click(
    await screen.findByRole('button', { name: /première heure libre/ }),
  );
  await user.type(await screen.findByLabelText('Prénom'), 'Fatou');
  await user.type(screen.getByLabelText('Nom'), 'Diallo');
  await user.type(screen.getByLabelText('Téléphone'), '77 000 00 00');
}

beforeEach(() => {
  window.sessionStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'], now: MAINTENANT });
  server.use(...appointmentsHandlers);
  servirSemaine();
  servirHeures(['09:00', '10:30', '14:00']);
});

afterEach(() => vi.useRealTimers());

describe('page Prendre rendez-vous', () => {
  test(
    'une demande envoyée affiche le nom et le téléphone saisis, sans dire « confirmé »',
    async () => {
      const recus = accepter();
      const user = ouvrir();
      await remplir(user);
      expect(
        screen.getByRole('checkbox', { name: /WhatsApp/ }),
      ).not.toBeChecked();
      await user.click(envoi());

      expect(
        await screen.findByRole('heading', { name: 'Demande envoyée' }),
      ).toHaveFocus();
      expect(screen.getByText('Fatou Diallo')).toBeInTheDocument();
      expect(screen.getByText('77 000 00 00')).toBeInTheDocument();
      expect(screen.getByText('RDV-1')).toBeInTheDocument();
      expect(
        screen.getByText(/Le centre doit encore la confirmer/),
      ).toBeInTheDocument();
      expect(screen.queryByText(/confirmé/i)).not.toBeInTheDocument();
      expect(recus).toEqual([
        {
          date: '2027-01-08',
          heure_debut: '10:30',
          patient_prenom: 'Fatou',
          patient_nom: 'Diallo',
          patient_phone: '77 000 00 00',
          patient_email: '',
          motif: 'Consultation nouveau malade',
          want_reminder: false,
        },
      ]);
      expect(
        screen.getByRole('link', { name: 'Annuler ce rendez-vous' }),
      ).toHaveAttribute('href', '/public/rendez-vous/annuler/jeton-1');
    },
    DELAI,
  );

  test('montre la semaine : libres, complet, fermé, passé', async () => {
    const user = ouvrir();
    expect(
      await screen.findByRole('button', {
        name: /mercredi 6 janvier, 5 libres/i,
      }),
    ).toBeEnabled();
    expect(bouton(/vendredi 8 janvier, 1 libre$/i)).toBeEnabled();
    expect(bouton(/lundi 4 janvier, passé/i)).toBeDisabled();
    expect(bouton(/jeudi 7 janvier, complet/i)).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: /samedi/i }),
    ).not.toBeInTheDocument();
    expect(bouton('Semaine précédente')).toBeDisabled();

    await user.click(bouton('Semaine suivante'));
    expect(
      await screen.findByRole('button', { name: /mercredi 13 janvier/i }),
    ).toBeInTheDocument();
    await user.click(bouton('Semaine précédente'));
    expect(
      await screen.findByRole('button', { name: /mercredi 6 janvier/i }),
    ).toBeInTheDocument();
  });

  test('un jour férié se dit « fermé », un samedi ouvert se montre', async () => {
    servirSemaine({ libres: [0, 0, 0, 0, 2, 3, 0], fermes: [3, 6] });
    ouvrir();
    expect(
      await screen.findByRole('button', {
        name: /samedi 9 janvier, 3 libres/i,
      }),
    ).toBeEnabled();
    expect(bouton(/jeudi 7 janvier, fermé/i)).toBeDisabled();
  });

  test('ouvre la semaine de la première heure libre quand celle-ci est pleine', async () => {
    const debuts = servirSemaine({
      libres: [0, 0, 0, 0, 0, 0, 0],
      premiere: { date: '2027-01-20', heure_debut: '09:00' },
    });
    ouvrir();
    expect(
      await screen.findByRole('button', { name: /^mercredi 20 janvier, /i }),
    ).toBeInTheDocument();
    expect(debuts).toEqual(['2027-01-04', '2027-01-18']);
  });

  test('garde le focus quand le bouton « première heure libre » disparaît', async () => {
    const user = ouvrir();
    await user.click(
      await screen.findByRole('button', { name: /première heure libre/ }),
    );
    expect(await screen.findByLabelText('Prénom')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Quel jour ?' })).toHaveFocus();
  });

  test('dit quand aucune heure n’est libre', async () => {
    servirSemaine({ libres: [0, 0, 0, 0, 0, 0, 0], premiere: null });
    ouvrir();
    expect(
      await screen.findByText(/Aucune heure n’est libre pour le moment/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /première heure libre/ }),
    ).not.toBeInTheDocument();
  });

  test('« Autre » demande une précision et l’envoie comme motif', async () => {
    const recus = accepter();
    const user = ouvrir();
    await remplir(user);
    await user.click(bouton(/^Un examen précis/));
    expect(envoi()).toBeDisabled();
    expect(
      screen.getByText('Choisissez l’examen demandé.'),
    ).toBeInTheDocument();
    await user.click(bouton('Autre'));
    expect(screen.getByText('Précisez l’examen demandé.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Précisez l’examen'), 'Fond d’œil');
    await user.click(envoi());
    await screen.findByText('Demande envoyée');
    expect(recus[0]).toMatchObject({ motif: 'Fond d’œil' });
    expect(recus[0]).not.toHaveProperty('motif_autre');
  }, 20000);

  test('dit toujours ce qui manque, et n’envoie rien avant', async () => {
    const user = ouvrir();
    expect(envoi()).toBeDisabled();
    expect(
      screen.getByText('Dites d’abord pourquoi vous venez.'),
    ).toBeInTheDocument();
    await user.click(bouton(/^Visite de suivi/));
    await user.click(
      await screen.findByRole('button', { name: /mercredi 6 janvier/i }),
    );
    expect(screen.getByText('Choisissez une heure.')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /^14\sh$/ }));
    expect(
      screen.getByText('Il manque le prénom et le nom.'),
    ).toBeInTheDocument();
    const telephone = screen.getByLabelText('Téléphone');
    await user.type(telephone, '77');
    await user.tab();
    await waitFor(() => expect(telephone).toBeInvalid());
    expect(telephone).toHaveAccessibleDescription(/à 9 chiffres/);
  });

  test(
    'une heure prise entre-temps : la raison s’affiche et l’heure disparaît',
    async () => {
      const user = ouvrir();
      await remplir(user);
      expect(bouton(/^10\sh\s30$/)).toHaveAttribute('aria-pressed', 'true');
      server.use(
        http.post(URL_RESERVER, () =>
          HttpResponse.json(
            { detail: 'Ce créneau n’est plus disponible.' },
            { status: 400 },
          ),
        ),
      );
      servirHeures(['09:00']);
      await user.click(envoi());
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Ce créneau n’est plus disponible.',
      );
      await waitFor(() =>
        expect(
          screen.queryByRole('button', { name: /^10\sh\s30$/ }),
        ).not.toBeInTheDocument(),
      );
      expect(envoi()).toBeDisabled();
      expect(screen.getByLabelText('Prénom')).toHaveValue('Fatou');
    },
    DELAI,
  );

  test('une panne se dit et se réessaie', async () => {
    server.use(http.get(URL_SEMAINE, () => HttpResponse.error()));
    const user = ouvrir();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'n’ont pas pu être chargés',
    );
    servirSemaine();
    await user.click(bouton('Réessayer'));
    server.use(http.get(URL_JOUR, () => HttpResponse.error()));
    await user.click(
      await screen.findByRole('button', { name: /mercredi 6 janvier/i }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Les heures libres n’ont pas pu être chargées.',
    );
    servirHeures([]);
    await user.click(bouton('Réessayer'));
    expect(
      await screen.findByText('Il n’y a plus d’heure libre ce jour-là.'),
    ).toBeInTheDocument();
  });
});

describe('changer l’heure après l’envoi', () => {
  /** Le serveur déplace la MÊME demande : même numéro, même jeton. */
  function deplacer() {
    const recus: Corps[] = [];
    server.use(
      http.post(URL_CHANGER, async ({ request, params }) => {
        const corps = (await request.json()) as Corps;
        recus.push({ jeton: params.token, ...corps });
        return HttpResponse.json({
          numero_rdv: 'RDV-1',
          date: corps.date,
          heure_debut: `${String(corps.heure_debut)}:00`,
          heure_fin: '14:30:00',
          statut: 'en_attente',
          token_annulation: 'jeton-1',
        });
      }),
    );
    return recus;
  }

  const recharger = () => {
    cleanup();
    return ouvrir();
  };

  async function demander(user: Utilisateur) {
    await remplir(user);
    await user.click(envoi());
    await screen.findByRole('heading', { name: 'Demande envoyée' });
  }

  async function prendreQuatorzeHeures(user: Utilisateur) {
    await user.click(bouton('Changer l’heure'));
    expect(
      screen.getByRole('heading', { name: 'Changer l’heure' }),
    ).toHaveFocus();
    await user.click(await screen.findByRole('button', { name: /^14\sh$/ }));
    await user.click(bouton('Prendre cette heure'));
  }

  test(
    'déplace la même demande, sans en créer une autre',
    async () => {
      const crees = accepter();
      const deplaces = deplacer();
      const user = ouvrir();
      await demander(user);
      await prendreQuatorzeHeures(user);

      expect(
        await screen.findByRole('heading', { name: 'Demande envoyée' }),
      ).toBeVisible();
      expect(deplaces).toEqual([
        { jeton: 'jeton-1', date: '2027-01-08', heure_debut: '14:00' },
      ]);
      expect(crees).toHaveLength(1);
      expect(screen.getByText('RDV-1')).toBeVisible();
      expect(screen.getByText('Fatou Diallo')).toBeVisible();
      expect(screen.getByText(/14\sh/)).toBeVisible();
    },
    DELAI,
  );

  test(
    '« Garder ma première heure » réaffiche la confirmation',
    async () => {
      accepter();
      const deplaces = deplacer();
      const user = ouvrir();
      await demander(user);
      await user.click(bouton('Changer l’heure'));
      await user.click(bouton('Garder ma première heure'));

      expect(
        screen.getByRole('heading', { name: 'Demande envoyée' }),
      ).toBeVisible();
      expect(screen.getByText('RDV-1')).toBeVisible();
      expect(screen.getByText(/10\sh\s30/)).toBeVisible();
      expect(deplaces).toEqual([]);
    },
    DELAI,
  );

  test(
    'un refus s’affiche, et la première heure reste à portée',
    async () => {
      accepter();
      server.use(
        http.post(URL_CHANGER, () =>
          HttpResponse.json(
            { message: 'Ce rendez-vous est déjà confirmé.' },
            { status: 400 },
          ),
        ),
      );
      const user = ouvrir();
      await demander(user);
      await prendreQuatorzeHeures(user);
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Ce rendez-vous est déjà confirmé.',
      );
      await user.click(bouton('Garder ma première heure'));
      expect(screen.getByText('RDV-1')).toBeVisible();
    },
    DELAI,
  );

  test(
    'sans réponse du serveur, le dit en français',
    async () => {
      accepter();
      server.use(http.post(URL_CHANGER, () => HttpResponse.error()));
      const user = ouvrir();
      await demander(user);
      await prendreQuatorzeHeures(user);
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Le serveur n’a pas répondu. Vérifiez la connexion, puis réessayez.',
      );
    },
    DELAI,
  );

  test(
    'la demande survit à un rechargement, sans nom, téléphone ni motif gardés',
    async () => {
      accepter();
      const deplaces = deplacer();
      await demander(ouvrir());
      const garde = JSON.stringify({ ...window.sessionStorage });
      expect(garde).toContain('RDV-1');
      expect(garde).not.toMatch(/Fatou|Diallo|77|Consultation|visite/i);

      const user = recharger();
      expect(
        await screen.findByRole('heading', { name: 'Demande envoyée' }),
      ).toBeVisible();
      expect(screen.getByText('RDV-1')).toBeVisible();
      expect(screen.queryByText('Pour')).not.toBeInTheDocument();
      expect(
        screen.getByText(/un message au numéro que vous avez donné/),
      ).toBeVisible();

      // Changer l'heure ne redemande ni le motif, ni le nom.
      await prendreQuatorzeHeures(user);
      await screen.findByRole('heading', { name: 'Demande envoyée' });
      expect(deplaces).toEqual([
        { jeton: 'jeton-1', date: '2027-01-08', heure_debut: '14:00' },
      ]);

      recharger();
      expect(await screen.findByText(/14\sh/)).toBeVisible();
    },
    DELAI,
  );

  test(
    'une demande passée est oubliée au rechargement',
    async () => {
      accepter();
      await demander(ouvrir());
      vi.setSystemTime(new Date('2027-01-09T08:00:00Z'));
      recharger();
      expect(
        screen.getByRole('heading', { name: 'Prendre rendez-vous' }),
      ).toBeVisible();
      expect(window.sessionStorage).toHaveLength(0);
    },
    DELAI,
  );

  test(
    'une demande annulée est oubliée',
    async () => {
      accepter();
      server.use(
        http.delete(
          `${env.API_URL}/rendez-vous/annuler/jeton-1/`,
          () => new HttpResponse(null, { status: 204 }),
        ),
      );
      await demander(ouvrir());
      cleanup();
      rtlRender(
        <QueryWrapper>
          <AnnulerRendezVousPage params={{ token: 'jeton-1' }} />
        </QueryWrapper>,
      );
      await userEvent.click(bouton('Annuler ce rendez-vous'));
      await screen.findByText('Rendez-vous annulé');
      expect(window.sessionStorage).toHaveLength(0);
    },
    DELAI,
  );

  test(
    'une autre demande reste possible, sur un formulaire vide',
    async () => {
      accepter();
      const user = ouvrir();
      await demander(user);
      await user.click(bouton('Demander un autre rendez-vous'));
      expect(
        screen.getByRole('heading', { name: 'Prendre rendez-vous' }),
      ).toHaveFocus();
      expect(screen.queryByLabelText('Prénom')).not.toBeInTheDocument();
      expect(
        screen.getByText('Dites d’abord pourquoi vous venez.'),
      ).toBeVisible();
    },
    DELAI,
  );
});
