import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import type { RendezVous } from '@/features/appointments/types/schemas';
import type { Facture } from '@/features/billing/types/schemas';
import { server } from '@/testing/mocks/server';
import { allerVers, routeur } from '@/testing/navigation-de-test';
import { seConnecter } from '@/testing/profil-de-test';
import { rendrePage } from '@/testing/rendre-page';
import { screen, waitFor, within } from '@/testing/test-utils';
import { aujourdhui } from '@/utils/dates-fr';

import nextConfig from '../../../../next.config.mjs';
import FacturationPage from '../page';

vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
const telecharger = vi.hoisted(() => vi.fn());
vi.mock('@/utils/download-pdf', async (original) => ({
  ...(await original<typeof import('@/utils/download-pdf')>()),
  downloadPdf: telecharger,
}));

const API = `${env.API_URL}/billing/factures/`;
const JOUR = aujourdhui();

const LIGNE = {
  id: 1,
  prestation_id: 1,
  prestation_libelle: 'Consultation',
  description: 'Consultation',
  quantite: 1,
  prix_unitaire: '10000.00',
  montant: '10000.00',
};

const facture = (
  id: number,
  patient_nom: string,
  statut: Facture['statut'],
  autres: Partial<Facture> = {},
): Facture => ({
  id,
  numero: `FAC-${id}`,
  site_id: 2,
  site_libelle: 'Site du brouillon',
  rendez_vous_id: null,
  rendez_vous_numero: null,
  patient_nom,
  patient_prenom: 'Awa',
  patient_phone: '',
  date_emission: JOUR,
  statut,
  statut_display: statut,
  montant_total: '10000.00',
  montant_total_display: '10 000 FCFA',
  montant_paye: '0.00',
  reste_a_payer: '10000.00',
  notes: '',
  created: `${JOUR}T08:00:00Z`,
  modified: `${JOUR}T08:00:00Z`,
  lignes: [LIGNE],
  paiements: [],
  ...autres,
});

const rdv = (
  id: number,
  patient_nom: string,
  statut: RendezVous['statut'] = 'present',
): RendezVous => ({
  id,
  numero_rdv: `RDV-${id}`,
  date: JOUR,
  heure_debut: '09:30:00',
  heure_fin: '09:45:00',
  patient_nom,
  patient_prenom: 'Awa',
  patient_phone: '+221771234567',
  patient_email: '',
  motif: '',
  statut,
  notes_internes: '',
  token_annulation: 'jeton',
  reschedule_count: 0,
  want_reminder: true,
  created: `${JOUR}T08:00:00Z`,
});

let factures: Facture[];
let listes: URLSearchParams[];
/** Écritures reçues : « POST /billing/factures/ » et leur corps. */
let ecritures: { appel: string; corps: unknown }[];
let sites: { id: number; libelle: string }[];

const page = <T,>(results: T[]) =>
  HttpResponse.json({
    count: results.length,
    next: null,
    previous: null,
    results,
  });
const annonces = () =>
  useNotifications
    .getState()
    .notifications.map(({ title }) => title.replace(/\s/g, ' '));
const ligne = async (nom: string) =>
  (await screen.findByText(`Awa ${nom}`)).closest('tr') as HTMLElement;

async function noter(request: Request) {
  const texte = await request.text();
  ecritures.push({
    appel: `${request.method} ${new URL(request.url).pathname}`,
    corps: texte ? JSON.parse(texte) : null,
  });
}

beforeEach(() => {
  allerVers('/facturation?');
  routeur.replace.mockClear();
  telecharger.mockReset().mockResolvedValue(undefined);
  useNotifications.setState({ notifications: [] });
  window.localStorage.clear();
  seConnecter('STAFF');
  listes = [];
  ecritures = [];
  sites = [
    { id: 2, libelle: 'Site A' },
    { id: 3, libelle: 'Site B' },
  ];
  factures = [
    facture(1, 'Apayer', 'emise', {
      montant_paye: '4000.00',
      reste_a_payer: '6000.00',
    }),
    facture(2, 'Payee', 'payee', { lignes: [{ ...LIGNE, quantite: 2 }] }),
    facture(3, 'Brouillon', 'brouillon'),
    facture(4, 'Annulee', 'annulee'),
  ];
  const trouver = (id: unknown) =>
    factures.find((f) => f.id === Number(id)) ?? factures[0];

  server.use(
    http.get(API, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const rendezVous = params.get('rendez_vous_id');
      if (rendezVous) {
        return page(
          factures.filter((f) => f.rendez_vous_id === Number(rendezVous)),
        );
      }
      listes.push(params);
      const statut = params.get('statut');
      return page(factures.filter((f) => !statut || f.statut === statut));
    }),
    http.get(`${API}stats/`, ({ request }) =>
      HttpResponse.json({
        total: new URL(request.url).searchParams.has('date_start') ? 1 : 4,
        brouillon: 1,
        emise: 1,
        payee: 1,
        annulee: 1,
        montant_total_emis: '20000.00',
        montant_total_paye: '14000.00',
        solde_du: '6000.00',
      }),
    ),
    http.get(`${API}:id/`, ({ params }) =>
      HttpResponse.json(trouver(params.id)),
    ),
    http.post(API, async ({ request }) => {
      await noter(request);
      return HttpResponse.json(facture(50, 'Nouvelle', 'brouillon'));
    }),
    http.patch(`${API}:id/`, async ({ request, params }) => {
      await noter(request);
      return HttpResponse.json(trouver(params.id));
    }),
    http.post(`${API}:id/:geste/`, async ({ request, params }) => {
      await noter(request);
      return HttpResponse.json(trouver(params.id));
    }),
    http.get(`${env.API_URL}/billing/prestations/`, ({ request }) =>
      page(
        [
          { id: 1, libelle: 'Consultation', prix: '10000.00', is_active: true },
          { id: 2, libelle: 'Réfraction', prix: '5000.00', is_active: true },
          { id: 9, libelle: 'Retirée', prix: '1.00', is_active: false },
        ].filter(
          ({ is_active }) =>
            is_active ||
            new URL(request.url).searchParams.get('active_only') !== 'true',
        ),
      ),
    ),
    http.get(`${env.API_URL}/depistage/sites/active/`, () => page(sites)),
    http.get(`${env.API_URL}/rendez-vous/`, () =>
      page([
        rdv(20, 'Presente'),
        rdv(21, 'Facturee'),
        rdv(22, 'Attendue', 'confirme'),
      ]),
    ),
    http.get(`${env.API_URL}/rendez-vous/:id/`, ({ params }) =>
      HttpResponse.json(rdv(Number(params.id), 'Demandee')),
    ),
  );
});

describe('Facturation : la liste', () => {
  test('trois cartes filtrent la liste et donnent nombre et montant', async () => {
    const user = rendrePage(<FacturationPage />);
    const filtres = await screen.findByRole('group', {
      name: 'Filtrer les factures',
    });
    const aPayer = await within(filtres).findByRole('button', {
      name: /À payer.*6\s000 F CFA · dont 1 créée aujourd’hui/,
    });
    expect(
      within(filtres).getByRole('button', {
        name: /Payées.*14\s000 F CFA encaissés/,
      }),
    ).toBeVisible();

    await user.click(aPayer);
    expect(
      await screen.findByRole('heading', { name: 'Factures à payer' }),
    ).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByText('Awa Payee')).not.toBeInTheDocument(),
    );
    expect(listes.at(-1)?.get('statut')).toBe('emise');
  });

  test('montre prestations, reste dû et état', async () => {
    rendrePage(<FacturationPage />);
    const aPayer = await ligne('Apayer');
    expect(aPayer).toHaveTextContent(/reste 6\s000 F CFA/);
    expect(within(aPayer).getAllByText('À payer')[0]).toBeInTheDocument();
    expect(await ligne('Payee')).toHaveTextContent('2 × Consultation');
    expect(screen.queryByText(/XOF|FCFA|Émise/)).not.toBeInTheDocument();
    // L'API ne sait pas chercher une facture : pas de champ mort.
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  test('chaque état a son geste', async () => {
    rendrePage(<FacturationPage />);
    const boutons = async (nom: string) =>
      within(await ligne(nom))
        .queryAllByRole('button')
        .map((b) => b.getAttribute('aria-label'));
    expect(await boutons('Apayer')).toEqual([
      'Encaisser la facture de Awa Apayer',
      'Autres actions pour FAC-1',
    ]);
    expect(await boutons('Payee')).toEqual(['Reçu de Awa Payee']);
    expect(await boutons('Brouillon')).toEqual([
      'Finaliser la facture de Awa Brouillon',
      'Autres actions pour FAC-3',
    ]);
    expect(await boutons('Annulee')).toEqual([]);
  });

  test('médecin : consulte et imprime un reçu, sans tenir la caisse', async () => {
    seConnecter('DOCTEUR');
    allerVers('/facturation?rdv=20');
    const user = rendrePage(<FacturationPage />);
    await ligne('Payee');
    expect(
      screen.getByText('Consultation', { selector: 'span' }),
    ).toBeVisible();
    for (const nom of [
      /Nouvelle facture/,
      /Encaisser/,
      /Finaliser/,
      /Autres/,
    ]) {
      expect(
        screen.queryByRole('button', { name: nom }),
      ).not.toBeInTheDocument();
    }
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reçu de Awa Payee' }));
    expect(telecharger).toHaveBeenCalledWith(
      '/billing/factures/2/pdf/',
      expect.any(String),
      expect.anything(),
    );
  });

  test('agent de saisie : pas d’accès', async () => {
    seConnecter('DATA_ENTRY');
    rendrePage(<FacturationPage />);
    await waitFor(() =>
      expect(screen.queryByText(/Vérification/)).not.toBeInTheDocument(),
    );
    expect(listes).toHaveLength(0);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  test('l’ancienne fiche d’une facture mène à la liste', async () => {
    expect(await nextConfig.redirects()).toContainEqual({
      source: '/facturation/:id(\\d+)',
      destination: '/facturation',
      permanent: false,
    });
  });

  test('liste vide, puis liste en panne', async () => {
    factures = [];
    const user = rendrePage(<FacturationPage />);
    expect(
      await screen.findByText('Aucune facture pour l’instant.'),
    ).toBeVisible();
    await user.click(await screen.findByRole('button', { name: /^1.*Payées/ }));
    expect(
      await screen.findByText('Aucune facture ne correspond.'),
    ).toBeVisible();

    server.use(http.get(API, () => new HttpResponse(null, { status: 500 })));
    await user.click(screen.getByRole('button', { name: /À payer/ }));
    expect(
      await screen.findByText("Les factures n'ont pas pu être chargées."),
    ).toBeVisible();
  });
});

describe('Facturation : encaisser, finaliser, annuler', () => {
  const ouvrir = async () => {
    const user = rendrePage(<FacturationPage />);
    await user.click(
      await screen.findByRole('button', {
        name: 'Encaisser la facture de Awa Apayer',
      }),
    );
    return { user, fenetre: await screen.findByRole('dialog') };
  };

  test('le reste dû est prérempli, rien ne part sans le geste', async () => {
    const { user, fenetre } = await ouvrir();
    expect(fenetre).toHaveTextContent(
      /total 10\s000 F CFA · déjà payé 4\s000 F CFA · reste 6\s000 F CFA/,
    );
    expect(within(fenetre).getByLabelText(/^Montant/)).toHaveValue('6000');
    const mode = within(fenetre).getByLabelText('Mode');
    expect(
      within(mode)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Espèces', 'Wave', 'Orange Money', 'Virement bancaire']);
    expect(ecritures).toEqual([]);

    await user.selectOptions(mode, 'Wave');
    await user.type(
      within(fenetre).getByLabelText('Référence (facultatif)'),
      'T-1',
    );
    await user.click(
      within(fenetre).getByRole('button', { name: 'Encaisser' }),
    );
    await waitFor(() =>
      expect(ecritures).toEqual([
        {
          appel: 'POST /billing/factures/1/paiements/',
          corps: {
            montant: '6000',
            mode: 'wave',
            date_paiement: JOUR,
            reference: 'T-1',
          },
        },
      ]),
    );
    await waitFor(() => expect(annonces()).toEqual(['Encaissé : 6 000 F CFA']));
  });

  test('prévient si le montant est partiel ou trop élevé, refuse zéro', async () => {
    const { user, fenetre } = await ouvrir();
    const montant = within(fenetre).getByLabelText(/^Montant/);
    await user.clear(montant);
    await user.type(montant, '1000');
    expect(fenetre).toHaveTextContent(/Paiement partiel.*reste 5\s000 F CFA/);
    await user.clear(montant);
    await user.type(montant, '7000');
    expect(fenetre).toHaveTextContent(/Dépasse le montant dû de 1\s000 F CFA/);
    await user.clear(montant);
    await user.type(montant, '0');
    await user.click(
      within(fenetre).getByRole('button', { name: 'Encaisser' }),
    );
    expect(
      within(fenetre).getByText('Indiquez un montant supérieur à 0.'),
    ).toBeVisible();
    expect(ecritures).toEqual([]);
  });

  test('un refus garde la fenêtre ouverte et le dit', async () => {
    server.use(
      http.post(`${API}:id/paiements/`, () =>
        HttpResponse.json({ message: 'Refus de caisse.' }, { status: 400 }),
      ),
    );
    const { user, fenetre } = await ouvrir();
    await user.click(
      within(fenetre).getByRole('button', { name: 'Encaisser' }),
    );
    expect(await within(fenetre).findByRole('alert')).toHaveTextContent(
      /Refus de caisse.*Vérifiez le reste à payer/,
    );
    expect(annonces()).toEqual([]);
  });

  test('facture payée entre-temps : plus rien à encaisser', async () => {
    server.use(
      http.get(`${API}1/`, () =>
        HttpResponse.json(facture(1, 'Apayer', 'payee')),
      ),
    );
    const { fenetre } = await ouvrir();
    expect(
      await within(fenetre).findByText('Cette facture est déjà payée.'),
    ).toBeVisible();
    expect(
      within(fenetre).queryByRole('button', { name: 'Encaisser' }),
    ).not.toBeInTheDocument();
  });

  test('« Finaliser » émet le brouillon', async () => {
    const user = rendrePage(<FacturationPage />);
    await user.click(
      await screen.findByRole('button', {
        name: 'Finaliser la facture de Awa Brouillon',
      }),
    );
    await waitFor(() => expect(annonces()).toEqual(['Finalisé : FAC-3']));
    expect(ecritures.map(({ appel }) => appel)).toEqual([
      'POST /billing/factures/3/emettre/',
    ]);
  });

  test('« Finaliser » un brouillon vide le fait d’abord remplir', async () => {
    factures = [
      facture(3, 'Vide', 'brouillon', { lignes: [], rendez_vous_id: 20 }),
    ];
    const user = rendrePage(<FacturationPage />);
    await user.click(await screen.findByRole('button', { name: /^Finaliser/ }));
    expect(
      await screen.findByRole('dialog', { name: 'Nouvelle facture' }),
    ).toBeVisible();
    expect(ecritures).toEqual([]);
  });

  test('annuler rappelle les sommes encaissées et demande confirmation', async () => {
    const user = rendrePage(<FacturationPage />);
    const ouvrirQuestion = async () => {
      await user.click(
        await screen.findByRole('button', {
          name: 'Autres actions pour FAC-1',
        }),
      );
      await user.click(
        await screen.findByRole('menuitem', { name: 'Annuler la facture' }),
      );
      return screen.findByRole('alertdialog');
    };
    let question = await ouvrirQuestion();
    expect(question).toHaveTextContent(
      /Les 4\s000 F CFA déjà encaissés restent enregistrés/,
    );
    await user.click(within(question).getByRole('button', { name: /garder/ }));
    expect(ecritures).toEqual([]);

    question = await ouvrirQuestion();
    await user.click(
      within(question).getByRole('button', { name: 'Annuler la facture' }),
    );
    await waitFor(() => expect(annonces()).toEqual(['Annulée : FAC-1']));
    expect(ecritures.map(({ appel }) => appel)).toEqual([
      'POST /billing/factures/1/annuler/',
    ]);
  });
});

describe('Nouvelle facture', () => {
  const ouvrir = async () => {
    const user = rendrePage(<FacturationPage />);
    await user.click(
      await screen.findByRole('button', { name: 'Nouvelle facture' }),
    );
    const fenetre = await screen.findByRole('dialog');
    await within(fenetre).findByRole('button', { name: 'Créer et encaisser' });
    return { user, fenetre };
  };
  const sansRdv = async () => {
    window.localStorage.setItem('guiss.site-du-jour', '3');
    const { user, fenetre } = await ouvrir();
    await user.click(
      within(fenetre).getByRole('radio', { name: 'Sans rendez-vous' }),
    );
    await user.type(within(fenetre).getByLabelText(/^Nom/), 'Exemple');
    await user.type(within(fenetre).getByLabelText(/^Prénom/), 'Awa');
    return { user, fenetre };
  };

  test('propose les présents du jour sans facture, rien n’est choisi', async () => {
    factures.push(facture(5, 'Facturee', 'payee', { rendez_vous_id: 21 }));
    const { fenetre } = await ouvrir();
    const choix = within(fenetre).getByLabelText(/^Rendez-vous/);
    expect(choix).toHaveValue('');
    expect(
      within(choix)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([
      'Choisir le rendez-vous',
      'Awa Presente · rendez-vous de 09:30 · 77 123 45 67',
    ]);
    expect(
      within(fenetre)
        .getAllByRole('checkbox')
        .map((c) => c.getAttribute('data-state')),
    ).toEqual(['unchecked', 'unchecked']);
  });

  test('dit ce qui manque et n’envoie rien', async () => {
    const { user, fenetre } = await ouvrir();
    await user.click(
      within(fenetre).getByRole('button', { name: 'Créer et encaisser' }),
    );
    for (const message of [
      'Choisissez le site de la facture.',
      'Choisissez le rendez-vous, ou « Sans rendez-vous ».',
      'Choisissez au moins une prestation.',
      'Indiquez un montant supérieur à 0.',
    ]) {
      expect(within(fenetre).getByText(message)).toBeVisible();
    }
    expect(ecritures).toEqual([]);
  });

  test('créer et encaisser : créer, émettre, payer le total affiché', async () => {
    const { user, fenetre } = await sansRdv();
    expect(
      within(fenetre).getByText('Site de la facture : Site B'),
    ).toBeVisible();
    await user.click(
      within(fenetre).getByRole('checkbox', { name: /Consultation/ }),
    );
    const quantite = within(fenetre).getByLabelText('Quantité, Consultation');
    await user.clear(quantite);
    await user.type(quantite, '2');
    await user.click(
      within(fenetre).getByRole('button', { name: 'Ligne libre' }),
    );
    await user.type(
      within(fenetre).getByLabelText('Libellé de la ligne libre'),
      'Collyre',
    );
    await user.type(
      within(fenetre).getByLabelText('Prix unitaire (F CFA)'),
      '1500',
    );
    expect(within(fenetre).getByLabelText(/^Montant payé/)).toHaveValue(
      '21500',
    );

    await user.click(
      within(fenetre).getByRole('button', { name: 'Créer et encaisser' }),
    );
    await waitFor(() =>
      expect(annonces()).toEqual(['Encaissé : 21 500 F CFA']),
    );
    expect(ecritures).toEqual([
      {
        appel: 'POST /billing/factures/',
        corps: {
          site_id: 3,
          patient_nom: 'Exemple',
          patient_prenom: 'Awa',
          patient_phone: '',
          lignes: [
            {
              prestation_id: 1,
              description: 'Consultation',
              quantite: 2,
              prix_unitaire: '10000',
            },
            {
              prestation_id: null,
              description: 'Collyre',
              quantite: 1,
              prix_unitaire: '1500',
            },
          ],
          notes: '',
        },
      },
      { appel: 'POST /billing/factures/50/emettre/', corps: null },
      {
        appel: 'POST /billing/factures/50/paiements/',
        corps: {
          montant: '21500',
          mode: 'especes',
          date_paiement: JOUR,
          reference: '',
        },
      },
    ]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('en brouillon : aucun paiement', async () => {
    const { user, fenetre } = await sansRdv();
    await user.click(
      within(fenetre).getByRole('checkbox', { name: /Réfraction/ }),
    );
    await user.click(
      within(fenetre).getByRole('button', { name: 'Enregistrer en brouillon' }),
    );
    await waitFor(() =>
      expect(annonces()).toEqual(['Brouillon enregistré : FAC-50']),
    );
    expect(ecritures.map(({ appel }) => appel)).toEqual([
      'POST /billing/factures/',
    ]);
  });

  test('paiement perdu : on reprend l’encaissement, sans recréer la facture', async () => {
    factures.push(facture(50, 'Nouvelle', 'emise'));
    server.use(
      http.post(`${API}:id/paiements/`, () =>
        HttpResponse.json({ message: 'Panne.' }, { status: 500 }),
      ),
    );
    const { user, fenetre } = await sansRdv();
    await user.click(
      within(fenetre).getByRole('checkbox', { name: /Consultation/ }),
    );
    await user.click(
      within(fenetre).getByRole('button', { name: 'Créer et encaisser' }),
    );
    const reprise = await screen.findByRole('dialog', {
      name: 'Encaisser FAC-50',
    });
    expect(reprise).toHaveTextContent(
      'La facture est créée, mais le paiement n’est pas enregistré.',
    );
    expect(
      ecritures.filter(({ appel }) => appel === 'POST /billing/factures/'),
    ).toHaveLength(1);
  });

  test('paiement sans réponse, facture illisible : à vérifier, jamais « pas payé »', async () => {
    server.use(
      http.post(`${API}:id/paiements/`, () => HttpResponse.error()),
      http.get(`${API}50/`, () => new HttpResponse(null, { status: 502 })),
    );
    const { user, fenetre } = await sansRdv();
    await user.click(
      within(fenetre).getByRole('checkbox', { name: /Consultation/ }),
    );
    await user.click(
      within(fenetre).getByRole('button', { name: 'Créer et encaisser' }),
    );
    await waitFor(() =>
      expect(annonces()).toEqual(['Paiement à vérifier : FAC-50']),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(/pas enregistré/)).not.toBeInTheDocument();
  });

  describe('changer de patient', () => {
    const remplirAvecLeBrouillon = async () => {
      factures.push(
        facture(7, 'Presente', 'brouillon', {
          rendez_vous_id: 20,
          lignes: [{ ...LIGNE, quantite: 3 }],
          notes: 'Note du premier patient',
        }),
        facture(8, 'Facturee', 'brouillon', { rendez_vous_id: 21, lignes: [] }),
      );
      server.use(
        http.get(`${env.API_URL}/rendez-vous/`, () =>
          page([rdv(20, 'Presente'), rdv(21, 'Facturee')]),
        ),
      );
      const { user, fenetre } = await ouvrir();
      const choix = within(fenetre).getByLabelText(/^Rendez-vous/);
      await user.selectOptions(choix, '20');
      expect(
        within(fenetre).getByLabelText('Quantité, Consultation'),
      ).toHaveValue('3');
      expect(within(fenetre).getByLabelText(/^Notes/)).toHaveValue(
        'Note du premier patient',
      );
      return { user, fenetre, choix };
    };
    const reste = (fenetre: HTMLElement) => ({
      lignes: within(fenetre).queryAllByLabelText(/^Quantité/).length,
      notes: within(fenetre).getByLabelText<HTMLInputElement>(/^Notes/).value,
    });

    test('vers un brouillon vide : rien ne reste du premier', async () => {
      const { user, fenetre, choix } = await remplirAvecLeBrouillon();
      await user.selectOptions(choix, '21');
      expect(reste(fenetre)).toEqual({ lignes: 0, notes: '' });
    });

    test('vers « Sans rendez-vous » : rien ne reste non plus', async () => {
      const { user, fenetre } = await remplirAvecLeBrouillon();
      await user.click(
        within(fenetre).getByRole('radio', { name: 'Sans rendez-vous' }),
      );
      expect(reste(fenetre)).toEqual({ lignes: 0, notes: '' });
    });

    test('ce que l’agent a choisi lui-même reste', async () => {
      const { user, fenetre } = await ouvrir();
      await user.click(
        within(fenetre).getByRole('checkbox', { name: /Réfraction/ }),
      );
      await user.type(within(fenetre).getByLabelText(/^Notes/), 'À moi');
      await user.selectOptions(
        within(fenetre).getByLabelText(/^Rendez-vous/),
        '20',
      );
      expect(
        within(fenetre).getByRole('checkbox', { name: /Réfraction/ }),
      ).toBeChecked();
      expect(within(fenetre).getByLabelText(/^Notes/)).toHaveValue('À moi');
    });
  });

  test('depuis l’agenda : complète le brouillon du rendez-vous', async () => {
    factures.push(
      facture(7, 'Demandee', 'brouillon', {
        rendez_vous_id: 30,
        lignes: [],
        notes: 'Note automatique',
      }),
    );
    allerVers('/facturation?rdv=30');
    const user = rendrePage(<FacturationPage />);
    const fenetre = await screen.findByRole('dialog');
    expect(await within(fenetre).findByLabelText(/^Rendez-vous/)).toHaveValue(
      '30',
    );
    expect(
      within(fenetre).getByText('Site de la facture : Site du brouillon'),
    ).toBeVisible();
    await user.click(
      within(fenetre).getByRole('checkbox', { name: /Réfraction/ }),
    );
    await user.click(
      within(fenetre).getByRole('button', { name: 'Enregistrer en brouillon' }),
    );
    await waitFor(() =>
      expect(ecritures).toEqual([
        {
          appel: 'PATCH /billing/factures/7/',
          corps: {
            lignes: [
              {
                prestation_id: 2,
                description: 'Réfraction',
                quantite: 1,
                prix_unitaire: '5000',
              },
            ],
            notes: '',
          },
        },
      ]),
    );
    await waitFor(() =>
      expect(routeur.replace).toHaveBeenCalledWith('/facturation', {
        scroll: false,
      }),
    );
  });

  test('rendez-vous déjà facturé : le dit, sans le proposer', async () => {
    factures.push(facture(8, 'Demandee', 'emise', { rendez_vous_id: 31 }));
    allerVers('/facturation?rdv=31');
    rendrePage(<FacturationPage />);
    const fenetre = await screen.findByRole('dialog');
    expect(
      await within(fenetre).findByText(
        'Awa Demandee a déjà une facture pour ce rendez-vous : FAC-8.',
      ),
    ).toBeVisible();
    expect(within(fenetre).getByLabelText(/^Rendez-vous/)).toHaveValue('');
  });
});
