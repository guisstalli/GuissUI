import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import type { RendezVous } from '@/features/appointments/types/schemas';
import { server } from '@/testing/mocks/server';
import { allerVers, routeur } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';
import { aujourdhui, dateLongue, plusJours } from '@/utils/dates-fr';

import RendezVousPage from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const JOUR = aujourdhui();
const DEMAIN = plusJours(JOUR, 1);

const rdv = (
  id: number,
  patient_nom: string,
  heure_debut: string,
  statut: RendezVous['statut'],
  date = JOUR,
): RendezVous => ({
  id,
  numero_rdv: `RDV-${id}`,
  date,
  heure_debut,
  heure_fin: heure_debut,
  patient_nom,
  patient_prenom: 'Awa',
  patient_phone: '+221771234567',
  patient_email: '',
  motif: `Motif ${id}`,
  statut,
  notes_internes: '',
  token_annulation: 'jeton',
  reschedule_count: 0,
  want_reminder: true,
  created: `${JOUR}T08:00:00Z`,
});

let tous: RendezVous[];
let gestes: string[];
/** Statuts des factures, par rendez-vous. */
let factures: Record<string, string[]>;
let demandesFacture: string[];

const ligne = async (nom: string) =>
  (await screen.findByText(`Awa ${nom}`)).closest('tr') as HTMLElement;

beforeEach(() => {
  allerVers('/gestion/rendez-vous?');
  routeur.replace.mockClear();
  seConnecter('STAFF');
  gestes = [];
  factures = { '3': ['payee'] };
  demandesFacture = [];
  tous = [
    rdv(1, 'Attente', '23:58:00', 'en_attente'),
    rdv(2, 'Confirmee', '23:59:00', 'confirme'),
    rdv(3, 'Payee', '00:00:00', 'present'),
    rdv(4, 'Afacturer', '00:00:00', 'present'),
    rdv(5, 'Absente', '00:00:00', 'absent'),
    rdv(6, 'Annulee', '23:57:00', 'annule'),
    rdv(7, 'Lendemain', '09:00:00', 'en_attente', DEMAIN),
  ];
  server.use(
    http.get(`${env.API_URL}/rendez-vous/`, ({ request }) => {
      const p = new URL(request.url).searchParams;
      const results = tous.filter(
        (r) =>
          (!p.get('statut') || r.statut === p.get('statut')) &&
          r.date >= (p.get('date_from') ?? '') &&
          r.date <= (p.get('date_to') ?? '9999'),
      );
      return HttpResponse.json({
        count: results.length,
        next: null,
        previous: null,
        results,
      });
    }),
    http.patch(
      `${env.API_URL}/rendez-vous/:id/:geste/`,
      ({ params: { id, geste } }) => {
        gestes.push(`${id}/${geste}`);
        return HttpResponse.json({});
      },
    ),
    http.get(`${env.API_URL}/billing/factures/`, ({ request }) => {
      const id = new URL(request.url).searchParams.get('rendez_vous_id') ?? '';
      demandesFacture.push(id);
      const results = (factures[id] ?? []).map((statut) => ({ id: 9, statut }));
      return HttpResponse.json({ count: results.length, results });
    }),
  );
});

describe('la journée', () => {
  test("s'ouvre sur aujourd'hui, avec le motif et le téléphone", async () => {
    rendrePage(<RendezVousPage />);

    const premiere = await ligne('Attente');
    expect(premiere).toHaveTextContent('23:58');
    expect(premiere).toHaveTextContent('Motif 1');
    expect(premiere).toHaveTextContent('77 123 45 67');
    expect(screen.queryByText('Awa Lendemain')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: "Aujourd'hui" })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('les tuiles comptent et filtrent ; un second clic rend toute la liste', async () => {
    const user = rendrePage(<RendezVousPage />);
    await ligne('Attente');
    const tuiles = screen.getByRole('group', {
      name: 'Filtrer les rendez-vous du jour',
    });
    expect(
      within(tuiles)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual([
      expect.stringMatching(/^6 .*Rendez-vous du jour.*2 encore à venir/),
      expect.stringMatching(/^1 .*À confirmer/),
      expect.stringMatching(/^1 .*Confirmés/),
      expect.stringMatching(/^2 .*sur 3.*Présents/),
      expect.stringMatching(/^2 .*Absents ou annulés.*à rappeler/),
    ]);

    const autres = within(tuiles).getByRole('button', { name: /Absents/ });
    await user.click(autres);
    expect(screen.getByText('Awa Absente')).toBeInTheDocument();
    expect(screen.getByText('Awa Annulee')).toBeInTheDocument();
    expect(screen.queryByText('Awa Attente')).not.toBeInTheDocument();

    await user.click(autres);
    expect(screen.getByText('Awa Attente')).toBeInTheDocument();
  });

  test('un filtre vide le dit et propose de tout revoir', async () => {
    tous = tous.filter((r) => r.statut !== 'confirme');
    allerVers('/gestion/rendez-vous?etat=confirme');
    const user = rendrePage(<RendezVousPage />);

    expect(
      await screen.findByText("Aucun rendez-vous dans cet état aujourd'hui."),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Voir tous les rendez-vous' }),
    );
    expect(await screen.findByText('Awa Attente')).toBeInTheDocument();
  });

  test('un échec n’est pas une journée vide', async () => {
    server.use(
      http.get(`${env.API_URL}/rendez-vous/`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    rendrePage(<RendezVousPage />);

    expect(await screen.findByText(/n'ont pas pu être chargés/)).toBeVisible();
    expect(
      await screen.findByText(
        /demandes des autres jours n'ont pas pu être chargées/,
      ),
    ).toBeVisible();
    expect(screen.getAllByText('indisponible')).toHaveLength(5);
  });

  test('les flèches mènent aux autres jours ; on n’y pointe pas d’avance', async () => {
    const user = rendrePage(<RendezVousPage />);
    await ligne('Attente');
    await user.click(screen.getByRole('button', { name: 'Jour suivant' }));

    const suivante = await ligne('Lendemain');
    expect(routeur.replace).toHaveBeenLastCalledWith(
      `/gestion/rendez-vous?jour=${DEMAIN}`,
      { scroll: false },
    );
    expect(
      within(suivante).getByRole('button', { name: /Confirmer/ }),
    ).toBeInTheDocument();
    expect(
      within(suivante).queryByRole('button', { name: /présent/ }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "Aujourd'hui" }));
    expect(await screen.findByText('Awa Attente')).toBeInTheDocument();
  });

  test('les demandes des autres jours restent à portée', async () => {
    rendrePage(<RendezVousPage />);
    expect(
      await screen.findByRole('link', { name: `${dateLongue(DEMAIN)} (1)` }),
    ).toHaveAttribute(
      'href',
      `/gestion/rendez-vous?jour=${DEMAIN}&etat=attente`,
    );
  });

  describe('demandes des autres jours illisibles ou trop nombreuses', () => {
    const attente = (reponse: () => Response | undefined) =>
      server.use(
        http.get(`${env.API_URL}/rendez-vous/`, ({ request }) =>
          new URL(request.url).searchParams.get('statut') === 'en_attente'
            ? reponse()
            : undefined,
        ),
      );

    test('une panne se dit et se réessaie', async () => {
      let panne = true;
      attente(() =>
        panne ? new HttpResponse(null, { status: 500 }) : undefined,
      );
      const user = rendrePage(<RendezVousPage />);
      const message = await screen.findByText(
        /Les demandes des autres jours n'ont pas pu être chargées/,
      );
      panne = false;
      await user.click(
        within(message.closest('[role=alert]') as HTMLElement).getByRole(
          'button',
          { name: 'Réessayer' },
        ),
      );
      expect(
        await screen.findByRole('link', { name: `${dateLongue(DEMAIN)} (1)` }),
      ).toBeVisible();
    });

    test('une liste coupée le dit', async () => {
      attente(() =>
        HttpResponse.json({
          count: 230,
          next: null,
          previous: null,
          results: [rdv(7, 'Lendemain', '09:00:00', 'en_attente', DEMAIN)],
        }),
      );
      rendrePage(<RendezVousPage />);
      expect(
        await screen.findByText(
          /229 demandes plus lointaines ne sont pas comptées/,
        ),
      ).toBeVisible();
    });
  });
});

describe('les gestes', () => {
  test('confirmer, et marquer présent un rendez-vous encore en attente', async () => {
    const user = rendrePage(<RendezVousPage />);
    const attente = await ligne('Attente');

    await user.click(
      within(attente).getByRole('button', { name: /Confirmer/ }),
    );
    await waitFor(() => expect(gestes).toEqual(['1/confirmer']));
    await user.click(
      within(await ligne('Attente')).getByRole('button', { name: /présent/ }),
    );
    await waitFor(() => expect(gestes).toEqual(['1/confirmer', '1/present']));
  });

  test('absent, depuis le menu de la ligne', async () => {
    const user = rendrePage(<RendezVousPage />);
    await user.click(
      within(await ligne('Confirmee')).getByRole('button', {
        name: 'Autres actions pour Awa Confirmee',
      }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Absent' }));
    await waitFor(() => expect(gestes).toEqual(['2/absent']));
  });

  test('annuler demande confirmation', async () => {
    const user = rendrePage(<RendezVousPage />);
    const ouvrir = async () => {
      await user.click(
        within(await ligne('Confirmee')).getByRole('button', {
          name: /Autres actions/,
        }),
      );
      await user.click(
        await screen.findByRole('menuitem', { name: 'Annuler le rendez-vous' }),
      );
      return screen.findByRole('alertdialog', {
        name: 'Annuler ce rendez-vous ?',
      });
    };

    const question = await ouvrir();
    expect(question).toHaveTextContent('Awa Confirmee');
    await user.click(
      within(question).getByRole('button', { name: 'Non, garder' }),
    );
    expect(gestes).toEqual([]);

    await user.click(
      within(await ouvrir()).getByRole('button', {
        name: 'Annuler le rendez-vous',
      }),
    );
    await waitFor(() => expect(gestes).toEqual(['2/annuler']));
  });

  test('un rendez-vous terminé n’a plus de geste', async () => {
    rendrePage(<RendezVousPage />);
    expect(
      within(await ligne('Annulee')).queryByRole('button'),
    ).not.toBeInTheDocument();
  });
});

describe('selon le rôle', () => {
  test("l'accueil facture un rendez-vous honoré, une seule fois", async () => {
    factures['4'] = ['annulee'];
    rendrePage(<RendezVousPage />);

    expect(
      await within(await ligne('Payee')).findByText('Facture émise'),
    ).toBeInTheDocument();
    expect(
      await within(await ligne('Afacturer')).findByRole('link', {
        name: 'Facturer Awa Afacturer',
      }),
    ).toHaveAttribute('href', '/facturation?rdv=4');
    expect(demandesFacture.sort()).toEqual(['3', '4']);
  });

  test('le brouillon automatique reste à facturer', async () => {
    factures['4'] = ['brouillon'];
    rendrePage(<RendezVousPage />);
    expect(
      await within(await ligne('Afacturer')).findByRole('link', {
        name: /Facturer/,
      }),
    ).toBeInTheDocument();
  });

  test('facture illisible : on ne propose pas de facturer une seconde fois', async () => {
    server.use(
      http.get(`${env.API_URL}/billing/factures/`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    rendrePage(<RendezVousPage />);
    expect(
      await within(await ligne('Afacturer')).findByText('Facture indisponible'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /Facturer/ }),
    ).not.toBeInTheDocument();
  });

  test('le médecin agit et voit « Facture émise », sans pouvoir facturer', async () => {
    seConnecter('DOCTEUR');
    rendrePage(<RendezVousPage />);

    expect(
      within(await ligne('Attente')).getByRole('button', { name: /Confirmer/ }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Facture émise')).toBeInTheDocument();
    await waitFor(() => expect(demandesFacture).toHaveLength(2));
    expect(
      screen.queryByRole('link', { name: /Facturer/ }),
    ).not.toBeInTheDocument();
  });

  test.each([
    ['TECHNICIEN', false],
    ['ADMIN', true],
  ] as const)(
    '%s consulte : ni geste ni facture',
    async (role, voitReglages) => {
      seConnecter(role);
      rendrePage(<RendezVousPage />);

      expect(
        within(await ligne('Attente')).queryByRole('button'),
      ).not.toBeInTheDocument();
      expect(screen.getByText('Consultation')).toBeInTheDocument();
      expect(
        screen.queryByRole('columnheader', { name: 'Actions' }),
      ).not.toBeInTheDocument();
      expect(demandesFacture).toEqual([]);

      const reglages = { name: "Réglages de l'agenda" };
      if (voitReglages) {
        expect(await screen.findByRole('link', reglages)).toHaveAttribute(
          'href',
          '/gestion/rendez-vous/config',
        );
      } else {
        await waitFor(() =>
          expect(screen.queryByRole('link', reglages)).not.toBeInTheDocument(),
        );
      }
    },
  );

  test("l'agent de saisie n'a pas l'écran", async () => {
    seConnecter('DATA_ENTRY');
    rendrePage(<RendezVousPage />);
    await waitFor(() =>
      expect(screen.queryByText('Awa Attente')).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });
});

describe('la semaine', () => {
  // Un mercredi, loin d'aujourd'hui.
  const MERCREDI = '2026-05-13';

  beforeEach(() => {
    tous = [
      rdv(1, 'Matin', '10:30:00', 'confirme', MERCREDI),
      rdv(2, 'Tot', '07:15:00', 'en_attente', MERCREDI),
      rdv(3, 'Partie', '11:00:00', 'annule', MERCREDI),
    ];
    server.use(
      http.get(`${env.API_URL}/rendez-vous/config/`, () =>
        HttpResponse.json({
          slot_duration: 30,
          heure_debut: '09:00:00',
          heure_fin: '18:30:00',
          lundi: true,
          mardi: true,
          mercredi: true,
          jeudi: true,
          vendredi: true,
          samedi: false,
          dimanche: false,
        }),
      ),
      http.get(`${env.API_URL}/rendez-vous/jours-fermes/`, () =>
        HttpResponse.json([{ id: 1, date: '2026-05-14', motif: '' }]),
      ),
    );
    allerVers(`/gestion/rendez-vous?vue=semaine&jour=${MERCREDI}`);
  });

  test('du lundi au samedi, aux heures d’ouverture, jours fermés dits', async () => {
    rendrePage(<RendezVousPage />);
    await screen.findByText('Semaine du 11 mai 2026');
    await waitFor(() =>
      expect(
        screen.getAllByRole('columnheader').map((c) => c.textContent),
      ).toEqual([
        'Heure',
        'lun. 11',
        'mar. 12',
        'mer. 13',
        'jeu. 14 · fermé',
        'ven. 15',
        'sam. 16 · fermé',
      ]),
    );
    const heures = screen
      .getAllByRole('rowheader')
      .map((cellule) => cellule.textContent);
    // 07:00 : ce rendez-vous est avant l'ouverture, il ne doit pas disparaître.
    expect(heures[0]).toBe('07:00');
    expect(heures.at(-1)).toBe('18:00');

    expect(
      screen.getByRole('link', { name: /^10:30 Awa Matin.*Confirmé$/ }),
    ).toHaveAttribute('href', `/gestion/rendez-vous?jour=${MERCREDI}`);
    expect(screen.queryByText(/Awa Partie/)).not.toBeInTheDocument();
  });

  test('les flèches changent de semaine, un bouton revient à la nôtre', async () => {
    const user = rendrePage(<RendezVousPage />);
    await user.click(
      await screen.findByRole('button', { name: 'Semaine suivante' }),
    );
    expect(
      await screen.findByText('Semaine du 18 mai 2026'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cette semaine' }));
    expect(
      await screen.findByText(/aujourd’hui/, { selector: 'a' }),
    ).toBeInTheDocument();
  });
});
