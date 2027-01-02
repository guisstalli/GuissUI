import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import type { DemandeTerminer } from '@/features/exams/hooks/use-terminer-examen';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';
import { server } from '@/testing/mocks/server';

import {
  adulte,
  API,
  installerApi,
  ORDONNANCE_OPTIQUE,
  rendreConclusion,
} from './cadre-conclusion';

vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { id: '7', name: 'Awa Sarr', role: 'DOCTEUR' } }),
}));
vi.mock('next-auth/react', () => ({ getSession: async () => null }));
vi.mock('@/components/medicament-selector/medicament-selector', () => ({
  MedicamentSelector: ({
    value,
    onTextChange,
  }: {
    value: string;
    onTextChange: (v: string) => void;
  }) => (
    <input
      aria-label="Nom du médicament"
      value={value}
      onChange={(e) => onTextChange(e.target.value)}
    />
  ),
}));

const bouton = (nom: string) => screen.findByRole('button', { name: nom });

/** Rend la conclusion ; `terminer()` enregistre les ordonnances comme la fin. */
function ouvrir({
  ordonnances = [],
  statut = 200,
  refraction,
}: { ordonnances?: unknown[]; statut?: number; refraction?: object } = {}) {
  installerApi({ role: 'DOCTEUR', ordonnances });
  const envois: unknown[] = [];
  const examenAvec = (valeurs?: object) =>
    adulte({ technical_examen: { refraction: valeurs } });
  let auServeur = examenAvec(refraction);
  server.use(
    http.get(`${API}/depistage/examens/adultes/10/`, () =>
      HttpResponse.json(auServeur),
    ),
    http.get(`${API}/depistage/examens/adultes/10/ordonnance/prefill/`, () =>
      HttpResponse.json({
        od: { sphere: -1.25, cylindre: -0.5, axe: 90 },
        og: { sphere: -2, cylindre: null, axe: null },
        addition_od: null,
        addition_og: null,
        dp: null,
        dp_loin: 62,
      }),
    ),
    http.post(
      `${API}/depistage/examens/adultes/10/ordonnance/`,
      async ({ request }) => {
        envois.push(await request.json());
        return new HttpResponse('%PDF', {
          status: statut,
          headers: { 'Content-Type': 'application/pdf' },
        });
      },
    ),
  );
  const resultats: (boolean | undefined)[] = [];
  const onTerminer = vi.fn(async (demande: DemandeTerminer) => {
    resultats.push(await demande.enregistrerOrdonnances?.());
  });
  const { relire } = rendreConclusion({ examen: auServeur, onTerminer });
  return {
    envois,
    /** Réfraction enregistrée à nouveau ; `vue` : la page l'a déjà relue. */
    changerRefraction: (valeurs: object, { vue = true } = {}) => {
      auServeur = examenAvec(valeurs);
      if (vue) act(() => relire(auServeur));
    },
    terminer: async () => {
      const avant = resultats.length;
      await userEvent.click(await bouton("Terminer l'examen"));
      await waitFor(() => expect(resultats).toHaveLength(avant + 1));
      return resultats.at(-1);
    },
  };
}

beforeEach(() => useNotifications.setState({ notifications: [] }));

describe('ordonnance dans la conclusion', () => {
  test('sans ordonnance ouverte, rien n’est envoyé', async () => {
    const { envois, terminer } = ouvrir();
    await bouton('Ajouter une ordonnance');
    expect(await terminer()).toBe(true);
    expect(envois).toEqual([]);
  });

  test('lunettes : reprises de la réfraction, envoyées à la fin', async () => {
    const { envois, terminer } = ouvrir();
    await userEvent.click(await bouton('Ajouter une ordonnance'));
    await userEvent.click(await bouton('Ajouter la correction prescrite'));
    expect(await screen.findByLabelText('Sphère, œil droit')).toHaveValue(
      -1.25,
    );
    expect(envois).toEqual([]);
    expect(useGardeNavigationStore.getState().resteUneSaisie()).toBe(true);

    expect(await terminer()).toBe(true);

    expect(envois).toEqual([
      {
        type_ordonnance: 'OPTIQUE',
        prescription_data: {
          correction_optique: {
            prescrit: true,
            od: { sphere: -1.25, cylindre: -0.5, axe: 90 },
            og: { sphere: -2, cylindre: null, axe: null },
            addition_od: null,
            addition_og: null,
            dp: 62,
          },
          notes_generales: '',
        },
      },
    ]);
    expect(useGardeNavigationStore.getState().resteUneSaisie()).toBe(false);
  });

  test('sans prescription en réfraction, les valeurs reprises se disent mesurées', async () => {
    ouvrir({ refraction: { od_s: '-1.250', correction_prescrite: null } });
    await userEvent.click(await bouton('Ajouter une ordonnance'));
    await userEvent.click(await bouton('Ajouter la correction prescrite'));
    expect(
      await screen.findByText(
        /Aucune correction n'est prescrite en réfraction/,
      ),
    ).toBeVisible();
    expect(
      screen.queryByText(/Reprise de la correction/),
    ).not.toBeInTheDocument();
  });

  test('une prescription n’est jamais complétée par la mesure', async () => {
    // L'API comble chaque valeur absente par la réfraction mesurée.
    const { envois, terminer } = ouvrir({
      refraction: {
        od_s: '-1.500',
        od_c: '-0.500',
        od_a: '90.000',
        og_s: '-2.000',
        correction_prescrite: true,
        od_s_avec_correction_prescrite: '-1.250',
        og_s_avec_correction_prescrite: '-2.250',
        addition_od: '2.000',
        addition_og: '2.000',
        dp: '62.000',
      },
    });
    await userEvent.click(await bouton('Ajouter une ordonnance'));
    await userEvent.click(await bouton('Ajouter la correction prescrite'));
    expect(
      await screen.findByText(/Reprise de la correction prescrite/),
    ).toBeVisible();
    await terminer();
    expect(envois).toMatchObject([
      {
        prescription_data: {
          correction_optique: {
            od: { sphere: -1.25, cylindre: null, axe: null },
            og: { sphere: -2.25, cylindre: null, axe: null },
            addition_od: 2,
            addition_og: 2,
            dp: 62,
          },
        },
      },
    ]);
  });

  test('une valeur effacée part vide, pas à 0', async () => {
    const { envois, terminer } = ouvrir();
    await userEvent.click(await bouton('Ajouter une ordonnance'));
    await userEvent.click(await bouton('Ajouter la correction prescrite'));
    await userEvent.clear(await screen.findByLabelText('Sphère, œil droit'));
    await userEvent.clear(screen.getByLabelText('Distance pupillaire (mm)'));
    await terminer();
    expect(envois[0]).toMatchObject({
      prescription_data: {
        correction_optique: { od: { sphere: null }, dp: null },
      },
    });
  });

  test('médicament : « Les deux yeux » au départ, trois choix, nom et posologie exigés', async () => {
    const { envois, terminer } = ouvrir();
    await userEvent.click(await bouton('Ajouter une ordonnance'));
    await userEvent.click(await bouton('Ajouter des médicaments'));
    await userEvent.click(await bouton('Ajouter un médicament'));
    await userEvent.type(
      screen.getByLabelText('Nom du médicament'),
      'Vitamine A',
    );

    expect(await terminer()).toBe(false);
    expect(envois).toEqual([]);
    expect(await screen.findByText('Posologie requise')).toBeInTheDocument();
    expect(useNotifications.getState().notifications.at(-1)?.title).toBe(
      'Ordonnance à compléter',
    );
    await userEvent.type(
      screen.getByLabelText(/^Posologie/),
      '1 comprimé par jour',
    );

    const oeil = screen.getByRole('combobox', { name: /^Œil/ });
    expect(oeil).toHaveTextContent('Les deux yeux');
    await userEvent.click(oeil);
    expect(
      (await screen.findAllByRole('option')).map((o) => o.textContent),
    ).toEqual(['Œil droit', 'Œil gauche', 'Les deux yeux']);
    await userEvent.keyboard('{Escape}');

    expect(await terminer()).toBe(true);
    expect(envois).toEqual([
      {
        type_ordonnance: 'MEDICAMENTEUSE',
        prescription_data: expect.objectContaining({
          medicaments: [
            expect.objectContaining({
              nom_prescrit: 'Vitamine A',
              oeil: 'ODG',
              posologie: '1 comprimé par jour',
              duree_jours: null,
            }),
          ],
        }),
      },
    ]);
  });

  test('retirer une ordonnance pas encore enregistrée', async () => {
    const { envois, terminer } = ouvrir();
    await userEvent.click(await bouton('Ajouter une ordonnance'));
    await userEvent.click(await bouton('Ajouter la correction prescrite'));
    await userEvent.click(await bouton("Retirer l'ordonnance"));
    expect(await terminer()).toBe(true);
    expect(envois).toEqual([]);
  });

  test('ouvrir une ordonnance enregistrée sans la changer ne la renvoie pas', async () => {
    const { envois, terminer } = ouvrir({ ordonnances: [ORDONNANCE_OPTIQUE] });
    const partie = await screen.findByRole('region', {
      name: 'Correction optique',
    });
    expect(partie).toHaveTextContent('OD −1,25 (−0,75) 90° · OG −2,00');
    await userEvent.click(
      within(partie).getByRole('button', { name: 'Modifier' }),
    );
    expect(await screen.findByLabelText('Sphère, œil droit')).toHaveValue(
      -1.25,
    );
    expect(await terminer()).toBe(true);
    expect(envois).toEqual([]);

    await userEvent.clear(screen.getByLabelText('Sphère, œil droit'));
    await userEvent.type(screen.getByLabelText('Sphère, œil droit'), '-1.5');
    expect(await terminer()).toBe(true);
    expect(envois).toEqual([
      {
        type_ordonnance: 'OPTIQUE',
        prescription_data: {
          correction_optique: {
            ...ORDONNANCE_OPTIQUE.prescription_data.correction_optique,
            od: { sphere: -1.5, cylindre: -0.75, axe: 90 },
            addition_od: null,
            addition_og: null,
          },
          notes_generales: '',
        },
      },
    ]);
  });

  test('un refus de l’API arrête la fin et garde la saisie', async () => {
    const { terminer } = ouvrir({ statut: 500 });
    await userEvent.click(await bouton('Ajouter une ordonnance'));
    await userEvent.click(await bouton('Ajouter la correction prescrite'));
    await screen.findByLabelText('Sphère, œil droit');
    expect(await terminer()).toBe(false);
    expect(screen.getByLabelText('Sphère, œil droit')).toHaveValue(-1.25);
    expect(useGardeNavigationStore.getState().resteUneSaisie()).toBe(true);
  });

  test('liste illisible : on n’écrit pas par-dessus ce qu’on ne voit pas', async () => {
    installerApi({ role: 'DOCTEUR' });
    server.use(
      http.get(`${API}/depistage/examens/:type/:id/ordonnances/`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    rendreConclusion({ examen: adulte() });
    expect(
      await screen.findByText(/L'ordonnance n'a pas pu être chargée/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Ajouter une ordonnance' }),
    ).not.toBeInTheDocument();
  });
});

describe('lunettes : la réfraction change après l’ouverture du volet', () => {
  const PRESCRITE = {
    correction_prescrite: true,
    od_s_avec_correction_prescrite: '-1.500',
    od_c_avec_correction_prescrite: '0.000',
    og_s_avec_correction_prescrite: '-1.500',
    og_c_avec_correction_prescrite: '0.000',
  };
  const CORRIGEE = {
    ...PRESCRITE,
    od_s_avec_correction_prescrite: '-3.000',
    og_s_avec_correction_prescrite: '-3.000',
  };
  const sphere = (oeil: 'droit' | 'gauche') =>
    screen.findByLabelText(`Sphère, œil ${oeil}`);
  const ouvrirVolet = async (options: Parameters<typeof ouvrir>[0]) => {
    const outils = ouvrir(options);
    await userEvent.click(await bouton('Ajouter une ordonnance'));
    await userEvent.click(await bouton('Ajouter la correction prescrite'));
    await sphere('droit');
    return outils;
  };
  const spheres = (envois: unknown[]) =>
    envois.map((envoi) => {
      const { od, og } = (
        envoi as {
          prescription_data: {
            correction_optique: Record<'od' | 'og', { sphere: number }>;
          };
        }
      ).prescription_data.correction_optique;
      return [od.sphere, og.sphere];
    });
  const derniere = () => useNotifications.getState().notifications.at(-1);

  test('ce qui n’a pas été retouché suit la réfraction, et se dit', async () => {
    const { envois, terminer, changerRefraction } = await ouvrirVolet({
      refraction: PRESCRITE,
    });
    expect(await sphere('droit')).toHaveValue(-1.5);
    changerRefraction(CORRIGEE);

    expect(await sphere('droit')).toHaveValue(-3);
    expect(
      screen.getByText(/La réfraction a changé : valeurs mises à jour/),
    ).toBeVisible();
    expect(await terminer()).toBe(true);
    expect(spheres(envois)).toEqual([[-3, -3]]);
  });

  test.each([
    ['Reprendre la réfraction', -3],
    ['Garder ma saisie', -2],
  ])(
    'une valeur retouchée attend un choix avant la fin : « %s »',
    async (choix, attendue) => {
      const { envois, terminer, changerRefraction } = await ouvrirVolet({
        refraction: PRESCRITE,
      });
      await userEvent.clear(await sphere('droit'));
      await userEvent.type(await sphere('droit'), '-2');
      changerRefraction(CORRIGEE);

      expect(await sphere('droit')).toHaveValue(-2);
      expect(await sphere('gauche')).toHaveValue(-3);
      expect(
        screen.getByText(/Sphère, œil droit : −2,00 ici, −3,00 en réfraction/),
      ).toBeVisible();
      expect(await terminer()).toBe(false);
      expect(envois).toEqual([]);
      expect(derniere()?.title).toBe('Réfraction modifiée');

      await userEvent.click(await bouton(choix));
      expect(await terminer()).toBe(true);
      expect(spheres(envois)).toEqual([[attendue, -3]]);
    },
  );

  test('un second changement garde le choix encore en attente', async () => {
    const { envois, terminer, changerRefraction } = await ouvrirVolet({
      refraction: PRESCRITE,
    });
    await userEvent.clear(await sphere('droit'));
    await userEvent.type(await sphere('droit'), '-2');
    changerRefraction(CORRIGEE);
    changerRefraction({
      ...CORRIGEE,
      og_s_avec_correction_prescrite: '-3.500',
    });
    expect(await terminer()).toBe(false);
    await userEvent.click(await bouton('Reprendre la réfraction'));
    expect(await terminer()).toBe(true);
    expect(spheres(envois)).toEqual([[-3, -3.5]]);
  });

  test('changée au serveur sans que la page l’ait relue : rien ne part avant d’avoir vu', async () => {
    const { envois, terminer, changerRefraction } = await ouvrirVolet({
      refraction: PRESCRITE,
    });
    changerRefraction(CORRIGEE, { vue: false });

    expect(await terminer()).toBe(false);
    expect(envois).toEqual([]);
    expect(derniere()?.title).toBe('Réfraction modifiée');
    expect(await sphere('droit')).toHaveValue(-3);

    expect(await terminer()).toBe(true);
    expect(spheres(envois)).toEqual([[-3, -3]]);
  });

  test('examen impossible à relire : l’ordonnance ne part pas', async () => {
    const { envois, terminer } = await ouvrirVolet({ refraction: PRESCRITE });
    server.use(
      http.get(`${API}/depistage/examens/adultes/10/`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    expect(await terminer()).toBe(false);
    expect(envois).toEqual([]);
    expect(derniere()?.title).toBe('Ordonnance non envoyée');
  });

  test('la prescription est retirée : l’ordonnance attend un choix', async () => {
    const { envois, terminer, changerRefraction } = await ouvrirVolet({
      refraction: PRESCRITE,
    });
    changerRefraction({ correction_prescrite: false, od_s: '-1.000' });

    expect(
      await screen.findByText(/La réfraction ne prescrit plus de correction/),
    ).toBeVisible();
    expect(await sphere('droit')).toHaveValue(-1.5);
    expect(await terminer()).toBe(false);
    await userEvent.click(await bouton("Retirer l'ordonnance"));
    expect(await terminer()).toBe(true);
    expect(envois).toEqual([]);
  });

  test('prescription retirée, ordonnance gardée : une mesure reprise ne la remplace pas', async () => {
    const { envois, terminer, changerRefraction } = await ouvrirVolet({
      refraction: PRESCRITE,
    });
    changerRefraction({ correction_prescrite: false, od_s: '-1.000' });
    await userEvent.click(await bouton('Garder ma saisie'));
    expect(
      screen.queryByText(/Reprise de la correction|sont celles mesurées/),
    ).not.toBeInTheDocument();
    changerRefraction({ correction_prescrite: false, od_s: '-5.000' });
    expect(await terminer()).toBe(true);
    expect(spheres(envois)).toEqual([[-1.5, -1.5]]);
  });

  test('ouverte sur les mesures : la prescription saisie ensuite les remplace', async () => {
    const { envois, terminer, changerRefraction } = await ouvrirVolet({
      refraction: { od_s: '-1.250', correction_prescrite: null },
    });
    changerRefraction(CORRIGEE);
    expect(await sphere('droit')).toHaveValue(-3);
    expect(screen.queryByText(/sont celles mesurées/)).not.toBeInTheDocument();
    expect(await terminer()).toBe(true);
    expect(spheres(envois)).toEqual([[-3, -3]]);
  });

  test('ordonnance déjà enregistrée : l’écart avec la réfraction se voit', async () => {
    const { changerRefraction } = ouvrir({
      ordonnances: [ORDONNANCE_OPTIQUE],
      refraction: {
        correction_prescrite: true,
        od_s_avec_correction_prescrite: '-1.250',
        od_c_avec_correction_prescrite: '-0.750',
        od_a_avec_correction_prescrite: '90.000',
        og_s_avec_correction_prescrite: '-2.000',
      },
    });
    await screen.findByRole('region', { name: 'Correction optique' });
    expect(screen.queryByText(/diffère/)).not.toBeInTheDocument();

    changerRefraction(CORRIGEE);
    expect(
      await screen.findByText(
        /L'ordonnance enregistrée diffère de la correction prescrite en réfraction : OD −3,00 · OG −3,00/,
      ),
    ).toBeVisible();
  });
});
