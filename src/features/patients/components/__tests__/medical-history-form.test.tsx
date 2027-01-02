import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import { useGardeNavigationStore } from '@/stores/garde-navigation-store';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';

import { MedicalHistoryForm } from '../medical-history-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const VALEURS = {
  patient: 2,
  has_antecedents: true,
  has_antecedents_medico_chirurgicaux: true,
  antecedents_medico_chirurgicaux: ['BA00 - Hypertension essentielle'],
  has_pathologie_ophtalmologique: false,
  pathologie_ophtalmologique: [],
  familial: ['GPAO'],
  autre_familial_detail: '',
  uses_screen: true,
  screen_time_hours_per_day: 6,
  addiction: null,
  type_addiction: [],
  autre_addiction_detail: '',
  tabagisme_detail: '',
};
const FICHE = {
  ...VALEURS,
  id: 1,
  created: '2026-09-16T10:00:00Z',
  modified: '2026-09-16T10:00:00Z',
};

function ouvrir(
  fiche: Record<string, unknown> | null,
  props: Partial<React.ComponentProps<typeof MedicalHistoryForm>> = {},
) {
  const envois: Record<string, unknown>[] = [];
  const onContinuer = vi.fn();
  server.use(
    http.get('*/depistage/patients/2/antecedent/', () =>
      fiche ? HttpResponse.json(fiche) : HttpResponse.json({}, { status: 404 }),
    ),
    http.post(
      '*/depistage/patients/2/antecedent/edit/',
      async ({ request }) => {
        const corps = (await request.json()) as Record<string, unknown>;
        envois.push(corps);
        return HttpResponse.json({ ...FICHE, ...corps });
      },
    ),
  );
  render(
    <MedicalHistoryForm
      patientId={2}
      suite={{ libelle: 'Enregistrer et continuer', onContinuer }}
      {...props}
    />,
    { wrapper: QueryWrapper },
  );
  return { envois, onContinuer };
}

const question = (nom: string) =>
  screen.findByRole('radiogroup', { name: nom });
const repondre = async (nom: string, reponse: string) =>
  userEvent.click(
    within(await question(nom)).getByRole('radio', { name: reponse }),
  );
const enregistrer = () =>
  userEvent.click(
    screen.getByRole('button', { name: 'Enregistrer et continuer' }),
  );
const GENERALE = 'Le patient a-t-il des antécédents médicaux ?';

it('déjà notés : un résumé daté, puis l’étape suivante sans rien envoyer', async () => {
  const { envois, onContinuer } = ouvrir(FICHE, { hasDriver: true });
  expect(await screen.findByText('Notés le 16/09/2026')).toBeVisible();
  expect(screen.getByText('BA00 - Hypertension essentielle')).toBeVisible();
  expect(screen.getByText('Non · rien à signaler')).toBeVisible();
  expect(screen.getByText('Glaucome (GPAO)')).toBeVisible();
  expect(
    screen.getByText('Écrans : 6 h par jour · addictions : non renseigné'),
  ).toBeVisible();

  await userEvent.click(screen.getByRole('button', { name: 'Étape suivante' }));
  expect(onContinuer).toHaveBeenCalled();
  expect(envois).toHaveLength(0);
});

it('aller-retour : modifier puis enregistrer sans rien changer renvoie les mêmes valeurs', async () => {
  const { envois } = ouvrir(FICHE, { hasDriver: true });
  await userEvent.click(
    await screen.findByRole('button', { name: 'Modifier' }),
  );
  await enregistrer();
  await waitFor(() => expect(envois).toHaveLength(1));
  expect(envois[0]).toEqual({
    ...VALEURS,
    autre_familial_detail: null,
    autre_addiction_detail: null,
    tabagisme_detail: null,
  });
});

it('aller-retour d’une fiche ancienne sans réponse générale : elle reste sans réponse', async () => {
  const { envois } = ouvrir({ ...FICHE, has_antecedents: null });
  await userEvent.click(
    await screen.findByRole('button', { name: 'Modifier' }),
  );
  await enregistrer();
  await waitFor(() => expect(envois).toHaveLength(1));
  expect(envois[0]).toMatchObject({
    has_antecedents: null,
    has_antecedents_medico_chirurgicaux: true,
    familial: ['GPAO'],
    screen_time_hours_per_day: 6,
  });
});

it('première saisie : rien n’est coché, et une question sans réponse part à null, jamais à « non »', async () => {
  const { envois, onContinuer } = ouvrir(null);
  const generale = await question(GENERALE);
  within(generale)
    .getAllByRole('radio')
    .forEach((radio) => expect(radio).not.toBeChecked());

  await repondre(GENERALE, 'Oui');
  await repondre('Pathologies ophtalmologiques', 'Non');
  // Répondre n'enregistre rien : seul le bouton le fait.
  expect(envois).toHaveLength(0);
  expect(useGardeNavigationStore.getState().resteUneSaisie()).toBe(true);

  await enregistrer();
  await waitFor(() => expect(envois).toHaveLength(1));
  expect(envois[0]).toMatchObject({
    has_antecedents: true,
    has_antecedents_medico_chirurgicaux: null,
    has_pathologie_ophtalmologique: false,
    uses_screen: null,
    addiction: null,
  });
  expect(onContinuer).toHaveBeenCalledWith({
    ton: 'succes',
    texte: 'Enregistré · 2 questions sans réponse',
  });
});

it('une précision manquante bloque en rouge, le reste se signale sans bloquer', async () => {
  const { envois } = ouvrir(null);
  await repondre(GENERALE, 'Oui');
  await repondre('Utilise un écran chaque jour', 'Oui');
  await enregistrer();
  expect(
    await screen.findByText(
      "Précisez le nombre d'heures, ou répondez « Non ».",
    ),
  ).toBeVisible();
  expect(screen.getByText('Complétez ce qui est en rouge.')).toBeVisible();
  expect(
    screen.getAllByText('Sans réponse : à demander au prochain passage.'),
  ).toHaveLength(2);
  expect(envois).toHaveLength(0);

  await userEvent.type(screen.getByLabelText('Heures par jour'), '2,5');
  await enregistrer();
  expect(
    await screen.findByText("Un nombre entier d'heures, de 0 à 24."),
  ).toBeVisible();
  expect(envois).toHaveLength(0);
});

it('« Non » n’efface qu’à l’enregistrement, et le dit avant', async () => {
  const { envois } = ouvrir(FICHE);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Modifier' }),
  );
  await repondre(GENERALE, 'Non');
  expect(screen.getByText(/effacera les réponses déjà notées/)).toBeVisible();
  expect(envois).toHaveLength(0);
  await enregistrer();
  await waitFor(() => expect(envois).toHaveLength(1));
  expect(envois[0]).toMatchObject({
    has_antecedents: false,
    antecedents_medico_chirurgicaux: [],
    familial: [],
    uses_screen: null,
  });
});

it('les addictions ne sont demandées qu’aux conducteurs', async () => {
  ouvrir(null);
  await repondre(GENERALE, 'Oui');
  expect(
    screen.queryByRole('radiogroup', { name: 'Addictions' }),
  ).not.toBeInTheDocument();
});

it('enregistrés ailleurs pendant la saisie : rien ne part avant de les avoir vus', async () => {
  const { envois } = ouvrir(null);
  await repondre(GENERALE, 'Oui');
  await repondre('Pathologies ophtalmologiques', 'Non');
  // Un collègue vient d'écrire la première fiche.
  server.use(
    http.get('*/depistage/patients/2/antecedent/', () =>
      HttpResponse.json(FICHE),
    ),
  );
  await enregistrer();
  expect(
    await screen.findByText(/Enregistrés ailleurs entre-temps/),
  ).toBeVisible();
  expect(envois).toHaveLength(0);
  // Sa saisie est reprise, celle d'ici reste ouverte.
  expect(screen.getByText('BA00 - Hypertension essentielle')).toBeVisible();

  await enregistrer();
  await waitFor(() => expect(envois).toHaveLength(1));
  expect(envois[0]).toMatchObject({
    has_antecedents: true,
    antecedents_medico_chirurgicaux: ['BA00 - Hypertension essentielle'],
    has_pathologie_ophtalmologique: false,
    familial: ['GPAO'],
    screen_time_hours_per_day: 6,
  });
});

it('modifiés ailleurs : la réponse changée ici l’emporte, le reste suit le collègue', async () => {
  const { envois } = ouvrir(FICHE);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Modifier' }),
  );
  await repondre('Utilise un écran chaque jour', 'Non');
  server.use(
    http.get('*/depistage/patients/2/antecedent/', () =>
      HttpResponse.json({
        ...FICHE,
        familial: ['GPAO', 'DIABETE'],
        modified: '2026-09-17T10:00:00Z',
      }),
    ),
  );
  await enregistrer();
  expect(
    await screen.findByText(/Enregistrés ailleurs entre-temps/),
  ).toBeVisible();
  expect(envois).toHaveLength(0);
  await enregistrer();
  await waitFor(() => expect(envois).toHaveLength(1));
  expect(envois[0]).toMatchObject({
    familial: ['GPAO', 'DIABETE'],
    uses_screen: false,
    screen_time_hours_per_day: null,
  });
});

it('une erreur de chargement n’est pas une fiche vide', async () => {
  server.use(
    http.get('*/depistage/patients/2/antecedent/', () =>
      HttpResponse.json({}, { status: 500 }),
    ),
  );
  render(
    <MedicalHistoryForm
      patientId={2}
      suite={{ libelle: 'Enregistrer', onContinuer: vi.fn() }}
    />,
    { wrapper: QueryWrapper },
  );
  expect(
    await screen.findByText(/antécédents n'ont pas pu être chargés/),
  ).toBeVisible();
  expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
});

it('un « non » écrit sans réponse générale n’a pas été demandé', async () => {
  ouvrir({
    ...FICHE,
    has_antecedents: null,
    has_antecedents_medico_chirurgicaux: false,
    antecedents_medico_chirurgicaux: [],
    has_pathologie_ophtalmologique: false,
    familial: [],
    uses_screen: null,
    screen_time_hours_per_day: null,
    addiction: false,
  });
  // L'ancien écran écrivait ces « non » quand on répondait « Non renseigné » :
  // la question se repose, au lieu d'un résumé « rien à signaler ».
  expect(await question(GENERALE)).toBeVisible();
  expect(screen.queryByText(/rien à signaler/)).not.toBeInTheDocument();
});
