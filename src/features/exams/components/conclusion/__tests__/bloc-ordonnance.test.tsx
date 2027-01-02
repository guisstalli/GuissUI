import { screen, waitFor, within } from '@testing-library/react';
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
  server.use(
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
  rendreConclusion({
    examen: adulte({ technical_examen: { refraction } }),
    onTerminer,
  });
  return {
    envois,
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

  test('médicament : l’œil se choisit, rien n’est posé d’avance', async () => {
    const { envois, terminer } = ouvrir();
    await userEvent.click(await bouton('Ajouter une ordonnance'));
    await userEvent.click(await bouton('Ajouter des médicaments'));
    await userEvent.click(await bouton('Ajouter un médicament'));
    const oeil = screen.getByRole('combobox', { name: /^Œil/ });
    expect(oeil).toHaveTextContent('Choisir…');
    await userEvent.type(
      screen.getByLabelText('Nom du médicament'),
      'Vitamine A',
    );
    await userEvent.type(
      screen.getByLabelText(/^Posologie/),
      '1 comprimé par jour',
    );

    expect(await terminer()).toBe(false);
    expect(envois).toEqual([]);
    expect(await screen.findByText('Œil concerné requis')).toBeInTheDocument();
    expect(useNotifications.getState().notifications.at(-1)?.title).toBe(
      'Ordonnance à compléter',
    );

    await userEvent.click(oeil);
    await userEvent.click(
      await screen.findByRole('option', { name: 'Aucun (traitement général)' }),
    );
    expect(await terminer()).toBe(true);
    expect(envois).toEqual([
      {
        type_ordonnance: 'MEDICAMENTEUSE',
        prescription_data: expect.objectContaining({
          medicaments: [
            expect.objectContaining({
              nom_prescrit: 'Vitamine A',
              oeil: 'NA',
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
