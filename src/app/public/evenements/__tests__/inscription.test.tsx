import { useQueryClient } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw';
import { describe, expect, test } from 'vitest';

import { env } from '@/config/env';
import type { EventPublic } from '@/features/events/types/schemas';
import { mockPublicEvents } from '@/testing/mocks/handlers/events';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender, screen, userEvent, waitFor } from '@/testing/test-utils';

import InscriptionPage from '../[slug]/inscription/page';
import AnnulerInscriptionPage from '../inscription/annuler/[token]/page';

type Utilisateur = ReturnType<typeof userEvent.setup>;
type Corps = Record<string, unknown>;

const URL_INSCRIRE = `${env.API_URL}/events/public/quartier/inscrire/`;
const DELAI = 20000;

function servir(champs: Partial<EventPublic> = {}) {
  server.use(
    http.get(`${env.API_URL}/events/public/quartier/`, () =>
      HttpResponse.json({
        ...mockPublicEvents[1],
        slug: 'quartier',
        date_event: '2999-01-16',
        ...champs,
      }),
    ),
  );
}

function accepter(reponse: Corps): Corps[] {
  const recus: Corps[] = [];
  server.use(
    http.post(URL_INSCRIRE, async ({ request }) => {
      recus.push((await request.json()) as Corps);
      return HttpResponse.json(reponse, { status: 201 });
    }),
  );
  return recus;
}

const refuser = (corps: Corps) =>
  server.use(
    http.post(URL_INSCRIRE, () => HttpResponse.json(corps, { status: 400 })),
  );

/** Rejoue la relecture que fait le navigateur au retour sur l'onglet. */
function Relire() {
  const client = useQueryClient();
  return (
    <button type="button" onClick={() => void client.invalidateQueries()}>
      relire
    </button>
  );
}

function ouvrir() {
  rtlRender(
    <QueryWrapper>
      <InscriptionPage params={{ slug: 'quartier' }} />
      <Relire />
    </QueryWrapper>,
  );
  return userEvent.setup();
}

async function remplir(user: Utilisateur) {
  await user.type(await screen.findByLabelText('Prénom'), 'Fatou');
  await user.type(screen.getByLabelText('Nom'), 'Diop');
  await user.type(screen.getByLabelText('Date de naissance'), '1991-04-03');
  await user.selectOptions(screen.getByLabelText('Sexe'), 'Femme');
}

const confirmer = (user: Utilisateur) =>
  user.click(screen.getByRole('button', { name: 'Confirmer mon inscription' }));

describe('page S’inscrire', () => {
  test(
    'n’envoie aucun accord WhatsApp sans geste de la personne',
    async () => {
      servir();
      const recus = accepter({
        numero_inscription: 'INS-7',
        token_annulation: 'jeton-7',
      });
      const user = ouvrir();
      await remplir(user);
      await user.type(screen.getByLabelText(/Téléphone/), '77 123 45 67');
      expect(
        screen.getByRole('checkbox', { name: /WhatsApp/ }),
      ).not.toBeChecked();
      await confirmer(user);

      expect(
        await screen.findByRole('heading', { name: 'Votre place est gardée' }),
      ).toHaveFocus();
      expect(screen.getByText('INS-7')).toBeInTheDocument();
      expect(recus[0]).toMatchObject({
        prenom: 'Fatou',
        phone_number: '+221771234567',
        accord_whatsapp: false,
      });
      expect(recus[0]).not.toHaveProperty('driver_data');
      expect(
        screen.getByRole('link', { name: 'Annuler mon inscription' }),
      ).toHaveAttribute(
        'href',
        '/public/evenements/inscription/annuler/jeton-7',
      );

      await user.click(
        screen.getByRole('button', { name: 'Inscrire une autre personne' }),
      );
      expect(await screen.findByLabelText('Prénom')).toHaveValue('');
      expect(
        screen.getByRole('heading', { name: 'S’inscrire à la journée' }),
      ).toHaveFocus();
      await user.click(screen.getByRole('checkbox', { name: /WhatsApp/ }));
      await remplir(user);
      await confirmer(user);
      await waitFor(() => expect(recus).toHaveLength(2));
      expect(recus[1]).toMatchObject({ accord_whatsapp: true });
    },
    DELAI,
  );

  test('relie chaque erreur à son champ', async () => {
    servir();
    const user = ouvrir();
    await user.type(await screen.findByLabelText(/Téléphone/), '12');
    await confirmer(user);
    const prenom = screen.getByLabelText('Prénom');
    await waitFor(() => expect(prenom).toBeInvalid());
    expect(prenom).toHaveAccessibleDescription('Prénom requis');
    expect(prenom).toHaveFocus();
    expect(screen.getByLabelText('Sexe')).toBeInvalid();
    expect(screen.getByLabelText(/Téléphone/)).toHaveAccessibleDescription(
      /Numéro de téléphone invalide/,
    );
  });

  test(
    'affiche la vraie raison du refus',
    async () => {
      servir();
      refuser({ detail: 'Ce numéro de téléphone est déjà inscrit.' });
      const user = ouvrir();
      await remplir(user);
      await confirmer(user);
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Ce numéro de téléphone est déjà inscrit.',
      );
    },
    DELAI,
  );

  test(
    'pose les refus du serveur sur les bons champs',
    async () => {
      servir();
      refuser({
        message: 'Validation error',
        extra: { fields: { nom: ['Nom trop long.'], inconnu: ['x'] } },
      });
      const user = ouvrir();
      await remplir(user);
      await confirmer(user);
      await waitFor(() =>
        expect(screen.getByLabelText('Nom')).toHaveAccessibleDescription(
          'Nom trop long.',
        ),
      );
    },
    DELAI,
  );

  test(
    'garde les champs du permis pour une journée de conducteurs',
    async () => {
      servir({ pour_conducteurs: true });
      const recus = accepter({ numero_inscription: 'INS-8' });
      const user = ouvrir();
      await remplir(user);
      await confirmer(user);
      await waitFor(() =>
        expect(screen.getByLabelText('Type de permis')).toBeInvalid(),
      );
      await user.type(screen.getByLabelText('Numéro de permis'), 'TH-1');
      await user.selectOptions(
        screen.getByLabelText('Type de permis'),
        'Léger',
      );
      await user.selectOptions(screen.getByLabelText('Service'), 'Privé');
      await user.selectOptions(
        screen.getByLabelText('Région de résidence'),
        'Dakar',
      );
      await confirmer(user);
      expect(await screen.findByText('INS-8')).toBeInTheDocument();
      expect(recus[0]).toMatchObject({
        driver_data: {
          numero_permis: 'TH-1',
          type_permis: 'Leger',
          service: 'Prive',
          zone_de_residence: 'Dakar',
        },
      });
      expect(
        screen.queryByRole('link', { name: 'Annuler mon inscription' }),
      ).not.toBeInTheDocument();
    },
    DELAI,
  );

  test('une journée complète ne montre pas de formulaire', async () => {
    servir({ places_restantes: 0 });
    ouvrir();
    expect(
      await screen.findByText('Cette journée est complète.'),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Prénom')).not.toBeInTheDocument();
  });

  test.each([
    [{ places_restantes: 0 }, 'Cette journée est complète.'],
    [{ statut: 'annule' as const }, 'Cette journée est annulée.'],
    [
      { lien_inscription_externe: 'https://inscription.exemple.test' },
      'L’inscription se fait maintenant sur un autre site.',
    ],
  ])(
    'une relecture ne remplace pas un formulaire en cours (%o)',
    async (champs, avis) => {
      servir();
      const user = ouvrir();
      await user.type(await screen.findByLabelText('Prénom'), 'Fatou');
      servir(champs);
      await user.click(screen.getByRole('button', { name: 'relire' }));

      expect(await screen.findByText(avis)).toBeVisible();
      expect(screen.getByLabelText('Prénom')).toHaveValue('Fatou');
    },
  );

  test(
    'plusieurs jours : la confirmation donne la période entière',
    async () => {
      servir({ date_event: '2999-01-16', date_fin: '2999-01-18' });
      accepter({ numero_inscription: 'INS-9' });
      const user = ouvrir();
      await remplir(user);
      await confirmer(user);
      expect(
        await screen.findByText(
          /à l’accueil, du mercredi 16 janvier au vendredi 18 janvier\./,
        ),
      ).toBeVisible();
    },
    DELAI,
  );

  test('l’adresse externe remplace le formulaire', async () => {
    servir({ lien_inscription_externe: 'https://inscription.exemple.test' });
    ouvrir();
    expect(
      await screen.findByRole('link', { name: /S’inscrire \(autre site/ }),
    ).toHaveAttribute('href', 'https://inscription.exemple.test');
    expect(screen.queryByLabelText('Prénom')).not.toBeInTheDocument();
  });
});

describe('page Annuler une inscription', () => {
  const URL_ANNULER = `${env.API_URL}/events/public/inscription/annuler/jeton/`;

  function ouvrirAnnulation() {
    rtlRender(
      <QueryWrapper>
        <AnnulerInscriptionPage params={{ token: 'jeton' }} />
      </QueryWrapper>,
    );
    return screen.getByRole('button', { name: 'Annuler mon inscription' });
  }

  test('n’annule qu’après un appui sur le bouton', async () => {
    let appels = 0;
    server.use(
      http.post(URL_ANNULER, () => {
        appels += 1;
        return HttpResponse.json({ statut: 'annule' });
      }),
    );
    const bouton = ouvrirAnnulation();
    expect(appels).toBe(0);
    await userEvent.click(bouton);
    expect(await screen.findByText('Inscription annulée')).toHaveFocus();
    expect(appels).toBe(1);
  });

  test('explique le refus', async () => {
    server.use(
      http.post(URL_ANNULER, () =>
        HttpResponse.json(
          { detail: 'Cette journée est passée.' },
          { status: 400 },
        ),
      ),
    );
    await userEvent.click(ouvrirAnnulation());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cette journée est passée.',
    );
    expect(screen.queryByText('Inscription annulée')).not.toBeInTheDocument();
  });
});
