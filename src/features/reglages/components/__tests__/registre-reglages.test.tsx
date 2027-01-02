import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test } from 'vitest';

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

import { RegistreReglages } from '../registre-reglages';

/** Valeurs inventées : aucune ne vient de la clinique. */
const METIER = [
  {
    cle: 'age_minimal_permis',
    libelle: 'Âge minimal du permis',
    aide: 'Aide de test.',
    type: 'entier',
    valeur: 21,
    defaut: 21,
    minimum: 2,
    maximum: 29,
    unite: 'ans',
  },
  {
    cle: 'logmar_zero_sans_stade',
    libelle: 'Sans stade',
    type: 'decimal',
    valeur: 1.1,
    defaut: null,
    minimum: 0,
    maximum: 4,
    nullable: true,
  },
  {
    cle: 'finalisation_exigees_adulte',
    libelle: 'Mesures adulte',
    type: 'texte',
    valeur: 'tension',
    defaut: 'tension',
    choix: ['acuite', 'refraction', 'tension'],
  },
  {
    cle: 'garde_examen_action',
    libelle: 'Action',
    type: 'texte',
    valeur: 'avertir',
    defaut: 'avertir',
    choix: ['bloquer', 'confirmer', 'avertir'],
  },
  {
    cle: 'portee_site_active',
    libelle: 'Portée par site',
    type: 'booleen',
    valeur: false,
    defaut: false,
  },
  {
    cle: 'passerelle_ia_delai_s',
    libelle: 'Passerelle : délai',
    type: 'entier',
    valeur: 7,
    defaut: 7,
  },
  {
    cle: 'reglage_tout_neuf',
    libelle: 'Réglage tout neuf',
    type: 'texte',
    valeur: 'abc',
    defaut: 'abc',
  },
  { cle: 'dictee_actif', libelle: 'Dictée', type: 'booleen', valeur: false },
];

let envois: { cle: string; corps: unknown }[];

beforeEach(() => {
  envois = [];
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({
        capabilities: ['config.manage'],
        is_superuser: false,
      }),
    ),
    http.get(`${env.API_URL}/reglages/`, () =>
      HttpResponse.json({ metier: METIER, infra: [], secrets: [] }),
    ),
    http.patch(`${env.API_URL}/reglages/:cle/`, async ({ request, params }) => {
      envois.push({ cle: String(params.cle), corps: await request.json() });
      return HttpResponse.json({});
    }),
  );
});

const ouvrir = async () => {
  const user = userEvent.setup();
  rtlRender(
    <QueryWrapper>
      <RegistreReglages />
    </QueryWrapper>,
  );
  await screen.findByLabelText('Trouver un réglage');
  return user;
};
const modifier = async (recherche: string, nom: string) => {
  const user = await ouvrir();
  await user.type(screen.getByLabelText('Trouver un réglage'), recherche);
  await user.click(screen.getByRole('button', { name: `Modifier : ${nom}` }));
  return user;
};
const enregistrer = () => screen.getByRole('button', { name: 'Enregistrer' });
const motif = () => screen.getByLabelText('Pourquoi ce changement ?');

describe('Registre des réglages', () => {
  test('familles repliées, réglages inconnus compris, dictée ailleurs', async () => {
    const user = await ouvrir();
    expect(screen.getByText('7 réglages en 7 familles')).toBeVisible();
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual([
      'Examens1',
      'Finalisation1 à confirmer1',
      'Acuité · moyenne LogMAR1',
      'Conducteurs1',
      'Journaux et accès1',
      "Passerelle d'IA1",
      'Autres réglages1',
    ]);
    expect(screen.queryByText('age_minimal_permis')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Conducteurs/ }));
    expect(screen.getByText('age_minimal_permis')).toBeVisible();
    // La valeur de l'API, avec son unité.
    expect(screen.getByText('21 ans')).toBeVisible();
  });

  test('cherche par nom sans accent, ou par clé', async () => {
    const user = await ouvrir();
    const champ = screen.getByLabelText('Trouver un réglage');
    await user.type(champ, 'age minimal');
    expect(screen.getByText('1 réglage trouvé')).toBeVisible();
    expect(screen.getByText('21 ans')).toBeVisible();
    await user.clear(champ);
    await user.type(champ, 'tout_neuf');
    expect(screen.getByText('Réglage tout neuf')).toBeVisible();
    await user.clear(champ);
    await user.type(champ, 'zzz');
    expect(
      screen.getByText('Aucun réglage ne correspond à « zzz ».'),
    ).toBeVisible();
  });

  test('un nombre : bornes de l’API, motif exigé, puis envoi', async () => {
    const user = await modifier('permis', 'Âge minimal du permis de conduire');
    const champ = screen.getByLabelText(
      'Nouvelle valeur (nombre entier, 2 à 29 ans)',
    );
    expect(champ).toHaveValue('21');
    await user.clear(champ);
    await user.type(champ, '40');
    await user.click(enregistrer());
    expect(screen.getByText('Entre 2 et 29 ans.')).toBeVisible();
    expect(screen.getByText(/Écrivez le motif/)).toBeVisible();

    await user.clear(champ);
    await user.type(champ, '20,5');
    await user.type(motif(), 'Essai');
    await user.click(enregistrer());
    expect(screen.getByText('Écrivez un nombre entier.')).toBeVisible();
    expect(envois).toEqual([]);

    await user.clear(champ);
    await user.type(champ, '20');
    await user.click(enregistrer());
    await waitFor(() =>
      expect(envois).toEqual([
        { cle: 'age_minimal_permis', corps: { valeur: 20, motif: 'Essai' } },
      ]),
    );
    await waitFor(() =>
      expect(
        screen.queryByLabelText('Pourquoi ce changement ?'),
      ).not.toBeInTheDocument(),
    );
  });

  test('vider un réglage qui l’admet envoie « vide », pas zéro', async () => {
    const user = await modifier(
      'sans_stade',
      'Acuité 0 sans stade (vide : exclue de la moyenne, comptée à part)',
    );
    await user.clear(screen.getByLabelText(/^Nouvelle valeur/));
    await user.type(motif(), 'Essai');
    await user.click(enregistrer());
    await waitFor(() =>
      expect(envois[0]?.corps).toEqual({ valeur: null, motif: 'Essai' }),
    );
  });

  test('mesures exigées : à cocher, au moins une', async () => {
    const user = await modifier(
      'finalisation',
      'Examen adulte : mesures exigées (sinon un motif)',
    );
    const mesures = screen.getByRole('group', { name: 'Mesures exigées' });
    await user.type(motif(), 'Essai');
    await user.click(
      within(mesures).getByRole('checkbox', { name: 'Tension' }),
    );
    await user.click(enregistrer());
    expect(screen.getByText('Cochez au moins une mesure.')).toBeVisible();
    await user.click(
      within(mesures).getByRole('checkbox', { name: 'Tension' }),
    );
    await user.click(within(mesures).getByRole('checkbox', { name: 'Acuité' }));
    await user.click(enregistrer());
    await waitFor(() =>
      expect(envois[0]?.corps).toEqual({
        valeur: 'acuite,tension',
        motif: 'Essai',
      }),
    );
  });

  test('un choix se dit en mots et part en code', async () => {
    const user = await modifier(
      'garde',
      'Examen du jour : action (une reprise exige un motif)',
    );
    expect(screen.getByRole('radio', { name: 'Avertir' })).toBeChecked();
    await user.click(
      screen.getByRole('radio', { name: 'Demander confirmation' }),
    );
    await user.type(motif(), 'Essai');
    await user.click(enregistrer());
    await waitFor(() =>
      expect(envois[0]?.corps).toEqual({ valeur: 'confirmer', motif: 'Essai' }),
    );
  });

  test('refus du serveur : dit, et la saisie reste', async () => {
    server.use(
      http.patch(`${env.API_URL}/reglages/:cle/`, () =>
        HttpResponse.json({ detail: 'Refus de test.' }, { status: 400 }),
      ),
    );
    const user = await modifier('portee', 'Portée par site');
    await user.click(screen.getByRole('radio', { name: 'Oui' }));
    await user.type(motif(), 'Essai');
    await user.click(enregistrer());
    expect(await screen.findByText('Refus de test.')).toBeVisible();
    expect(motif()).toHaveValue('Essai');
  });

  test('sans le droit propre à un réglage, il se lit seulement', async () => {
    const user = await ouvrir();
    await user.click(screen.getByRole('button', { name: /Passerelle/ }));
    expect(screen.getByText('Lecture seule')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /^Modifier/ }),
    ).not.toBeInTheDocument();
  });

  test('panne : le dit et propose de réessayer', async () => {
    server.use(
      http.get(
        `${env.API_URL}/reglages/`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    rtlRender(
      <QueryWrapper>
        <RegistreReglages />
      </QueryWrapper>,
    );
    expect(
      await screen.findByText("Les réglages n'ont pas pu être chargés."),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  });
});
