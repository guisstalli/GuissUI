import { HttpResponse, http } from 'msw';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import {
  rtlRender,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';

import { ReglagesAssistant } from '../reglages-assistant';

const CHAT = 'agent_profil_chat_';

function servir({
  droits = ['ai.models.manage'],
  valeurs = {},
  cleConfiguree = true,
}: {
  droits?: string[];
  valeurs?: Record<string, unknown>;
  cleConfiguree?: boolean;
} = {}) {
  const envois: { adresse: string; corps: unknown }[] = [];
  const registre: Record<string, unknown> = {
    dictee_actif: false,
    dictee_champs_actifs: 'conclusion.observation,plaintes.autre',
    ...valeurs,
  };
  const noter = async ({ request }: { request: Request }) => {
    envois.push({
      adresse: new URL(request.url).pathname.split('/reglages/')[1],
      corps: await request.json(),
    });
    return HttpResponse.json({});
  };
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({ capabilities: droits, is_superuser: false }),
    ),
    http.get(`${env.API_URL}/reglages/`, () =>
      HttpResponse.json({
        metier: Object.entries(registre).map(([cle, valeur]) => ({
          cle,
          valeur,
        })),
        infra: [],
        secrets: [{ cle: 'MISTRAL_API_KEY', configure: cleConfiguree }],
      }),
    ),
    http.patch(`${env.API_URL}/reglages/:cle/`, noter),
    http.put(`${env.API_URL}/reglages/profils-modele/:usage/`, noter),
  );
  return envois;
}

const ouvrir = () =>
  rtlRender(
    <QueryWrapper>
      <ReglagesAssistant />
    </QueryWrapper>,
  );
const carte = (name: string) => screen.findByRole('region', { name });

describe('Modèle de l’assistant', () => {
  test('sans le droit, tout se lit et rien ne se change', async () => {
    servir({ droits: [] });
    ouvrir();

    const assistant = await carte("L'assistant");
    expect(screen.getByText(/Consultation seule/)).toBeInTheDocument();
    expect(
      within(assistant).getByText("Réglé par l'environnement du serveur"),
    ).toBeInTheDocument();
    expect(within(assistant).getByLabelText('Fournisseur')).toBeDisabled();
    expect(
      screen.getByRole('checkbox', { name: 'Dictée allumée' }),
    ).toBeDisabled();
  });

  test('un changement exige un motif, puis part d’un bloc', async () => {
    const envois = servir({
      valeurs: {
        [`${CHAT}fournisseur`]: 'anthropic',
        [`${CHAT}modele`]: 'modele-a',
        [`${CHAT}effort`]: 2048,
        [`${CHAT}cache_ttl`]: '1h',
      },
    });
    ouvrir();
    const assistant = await carte("L'assistant");
    expect(
      within(assistant).getByText('Anthropic · modele-a'),
    ).toBeInTheDocument();

    await userEvent.selectOptions(
      within(assistant).getByLabelText('Effort de réflexion'),
      'Moyen',
    );
    await userEvent.click(
      within(assistant).getByRole('button', { name: 'Enregistrer' }),
    );
    expect(within(assistant).getByRole('alert')).toHaveTextContent(
      "Écrivez le motif : il reste dans l'historique.",
    );
    expect(envois).toHaveLength(0);

    await userEvent.type(
      within(assistant).getByLabelText('Pourquoi ce changement ?'),
      'Essai',
    );
    await userEvent.click(
      within(assistant).getByRole('button', { name: 'Enregistrer' }),
    );
    await waitFor(() => expect(envois).toHaveLength(1));
    expect(envois[0]).toEqual({
      adresse: 'profils-modele/chat/',
      corps: {
        fournisseur: 'anthropic',
        modele: 'modele-a',
        effort_niveau: 'medium',
        effort: 2048,
        cache_ttl: '1h',
        motif: 'Essai',
      },
    });
  });

  test('revenir à l’environnement vide les réglages, modèle avant fournisseur', async () => {
    const envois = servir({
      valeurs: {
        [`${CHAT}fournisseur`]: 'anthropic',
        [`${CHAT}modele`]: 'modele-a',
      },
    });
    ouvrir();
    const assistant = await carte("L'assistant");

    await userEvent.selectOptions(
      within(assistant).getByLabelText('Fournisseur'),
      "Celui de l'environnement",
    );
    expect(within(assistant).getByLabelText('Modèle')).toBeDisabled();
    await userEvent.type(
      within(assistant).getByLabelText('Pourquoi ce changement ?'),
      'Retour',
    );
    await userEvent.click(
      within(assistant).getByRole('button', { name: 'Enregistrer' }),
    );

    await waitFor(() =>
      expect(envois.map(({ adresse }) => adresse)).toEqual([
        `${CHAT}effort_niveau/`,
        `${CHAT}modele/`,
        `${CHAT}fournisseur/`,
        `${CHAT}effort/`,
        `${CHAT}cache_ttl/`,
      ]),
    );
    expect(envois[2].corps).toEqual({ valeur: '', motif: 'Retour' });
  });

  test('un refus du serveur s’affiche et la saisie reste', async () => {
    servir();
    server.use(
      http.put(`${env.API_URL}/reglages/profils-modele/:usage/`, () =>
        HttpResponse.json(
          { detail: 'Modèle hors de la liste autorisée.' },
          { status: 400 },
        ),
      ),
    );
    ouvrir();
    const rapports = await carte('Les rapports');
    await userEvent.selectOptions(
      within(rapports).getByLabelText('Fournisseur'),
      'Gemini',
    );
    await userEvent.type(within(rapports).getByLabelText('Modèle'), 'modele-z');
    await userEvent.type(
      within(rapports).getByLabelText('Pourquoi ce changement ?'),
      'Essai',
    );
    await userEvent.click(
      within(rapports).getByRole('button', { name: 'Enregistrer' }),
    );

    expect(await within(rapports).findByRole('alert')).toHaveTextContent(
      'Modèle hors de la liste autorisée.',
    );
    expect(within(rapports).getByLabelText('Modèle')).toHaveValue('modele-z');
  });

  test('réglages illisibles : l’écran le dit', async () => {
    servir();
    server.use(
      http.get(
        `${env.API_URL}/reglages/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    ouvrir();
    expect(
      await screen.findByText(/Impossible de charger les réglages/),
    ).toBeInTheDocument();
  });
});

describe('Dictée vocale', () => {
  test('éteinte par défaut, avec la condition pour l’allumer', async () => {
    servir({ cleConfiguree: false });
    ouvrir();
    const dictee = await carte('Dictée vocale');

    expect(within(dictee).getByText('Éteinte')).toBeInTheDocument();
    expect(
      within(dictee).getByText(/après l'accord de la Pre/),
    ).toBeInTheDocument();
    expect(
      within(dictee).getByText(/La clé du fournisseur manque sur le serveur/),
    ).toBeInTheDocument();
    expect(
      within(dictee).getByRole('checkbox', {
        name: 'Conclusion : observation',
      }),
    ).toBeChecked();
    expect(
      within(dictee).getByRole('checkbox', { name: "Commentaire d'examen" }),
    ).not.toBeChecked();
  });

  test('les champs partent avant l’interrupteur, avec le même motif', async () => {
    const envois = servir();
    ouvrir();
    const dictee = await carte('Dictée vocale');

    await userEvent.click(
      within(dictee).getByRole('checkbox', { name: 'Dictée allumée' }),
    );
    await userEvent.click(
      within(dictee).getByRole('checkbox', { name: 'Plaintes : autre' }),
    );
    await userEvent.type(
      within(dictee).getByLabelText('Pourquoi ce changement ?'),
      'Accord reçu',
    );
    await userEvent.click(
      within(dictee).getByRole('button', { name: 'Enregistrer' }),
    );

    await waitFor(() =>
      expect(envois).toEqual([
        {
          adresse: 'dictee_champs_actifs/',
          corps: { valeur: 'conclusion.observation', motif: 'Accord reçu' },
        },
        {
          adresse: 'dictee_actif/',
          corps: { valeur: true, motif: 'Accord reçu' },
        },
      ]),
    );
  });
});
