import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import { creerEnveloppe } from '@/features/exams/hooks/__tests__/serveur-examen';
import { useGardeNavigationStore } from '@/stores/garde-navigation-store';
import { server } from '@/testing/mocks/server';

import { DriverExperienceForm } from '../driver-experience-form';

test('un rechargement garde la saisie en cours, met à jour le reste, et la garde de sortie le sait', async () => {
  const fiche = {
    id: 1,
    visit_number: 1,
    date_visite: null as string | null,
    etat_conducteur: 'INACTIF',
    deces_cause: null,
    inactif_cause: 'Retraite',
    km_parcourus: null,
  };
  let actuelle = fiche;
  server.use(
    http.get('*/conducteurs/exams/10/driver-experience/', () =>
      HttpResponse.json(actuelle),
    ),
    http.all('*/accidents*', () => HttpResponse.json(null)),
  );
  const { queryClient, wrapper } = creerEnveloppe();
  render(
    <DriverExperienceForm
      examId={10}
      suite={{ libelle: 'Enregistrer et continuer', onContinuer: vi.fn() }}
    />,
    { wrapper },
  );
  const cause = await screen.findByLabelText(/cause d.*inactivité/i);
  await waitFor(() => expect(cause).toHaveValue('Retraite'));
  const { resteUneSaisie } = useGardeNavigationStore.getState();
  expect(resteUneSaisie()).toBe(false);

  await userEvent.clear(cause);
  await userEvent.type(cause, 'Maladie');
  actuelle = { ...fiche, date_visite: '2026-12-20' };
  await act(async () => {
    await queryClient.refetchQueries({ queryKey: ['driver-experience', 10] });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(cause).toHaveValue('Maladie');
  expect(screen.getByDisplayValue('2026-12-20')).toBeInTheDocument();
  expect(resteUneSaisie()).toBe(true);
});

const suite = { libelle: 'Enregistrer et continuer', onContinuer: vi.fn() };

function installer(fiche: Record<string, unknown> | null) {
  const envois: unknown[] = [];
  server.use(
    http.get('*/conducteurs/exams/10/driver-experience/', () =>
      HttpResponse.json(fiche),
    ),
    http.post(
      '*/conducteurs/exams/10/driver-experience/',
      async ({ request }) => {
        envois.push(await request.json());
        return HttpResponse.json({ id: 1, visit_number: 1 });
      },
    ),
    http.get('*/accidents-confirmation/', () =>
      HttpResponse.json({
        accidents: { nombre_accidents: 0 },
        confirme_a_cet_examen: false,
        confirme_le: null,
        confirme_par: null,
      }),
    ),
  );
  return envois;
}

const continuer = () =>
  userEvent.click(
    screen.getByRole('button', { name: 'Enregistrer et continuer' }),
  );

test('rouvrir puis enregistrer sans rien changer n’écrit rien', async () => {
  const fiche = {
    date_visite: '2026-12-20',
    etat_conducteur: 'INACTIF',
    deces_cause: null,
    inactif_cause: 'Retraite',
    km_parcourus: '50 000',
  };
  const envois = installer({ id: 1, visit_number: 3, ...fiche });
  render(<DriverExperienceForm examId={10} suite={suite} />, {
    wrapper: creerEnveloppe().wrapper,
  });
  await screen.findByDisplayValue('Retraite');
  await continuer();
  await waitFor(() => expect(suite.onContinuer).toHaveBeenCalled());
  expect(envois).toEqual([]);
});

const FICHE = {
  id: 1,
  visit_number: 3,
  date_visite: '2026-12-20',
  etat_conducteur: 'ACTIF',
  deces_cause: null,
  inactif_cause: null,
  km_parcourus: '50 000',
};
const ouvrirFiche = async () => {
  const { queryClient, wrapper } = creerEnveloppe();
  suite.onContinuer.mockClear();
  render(<DriverExperienceForm examId={10} suite={suite} />, { wrapper });
  const km = await screen.findByLabelText('Km parcourus');
  await waitFor(() => expect(km).toHaveValue('50 000'));
  await userEvent.clear(km);
  await userEvent.type(km, '60 000');
  return { km, queryClient };
};

test('seul le champ changé part : la date modifiée par un collègue reste la sienne', async () => {
  const envois = installer(FICHE);
  await ouvrirFiche();
  server.use(
    http.get('*/conducteurs/exams/10/driver-experience/', () =>
      HttpResponse.json({ ...FICHE, date_visite: '2027-01-02' }),
    ),
  );
  await continuer();
  await waitFor(() => expect(suite.onContinuer).toHaveBeenCalled());
  expect(envois).toEqual([{ km_parcourus: '60 000' }]);
});

test('le même champ changé par un collègue : rien ne part avant d’avoir vu sa valeur', async () => {
  const envois = installer(FICHE);
  const { km } = await ouvrirFiche();
  server.use(
    http.get('*/conducteurs/exams/10/driver-experience/', () =>
      HttpResponse.json({ ...FICHE, km_parcourus: '70 000' }),
    ),
  );
  await continuer();
  expect(
    await screen.findByText(/Km parcourus : « 70 000 » enregistré ailleurs/),
  ).toBeVisible();
  expect(envois).toEqual([]);
  expect(km).toHaveValue('60 000');

  await continuer();
  await waitFor(() => expect(envois).toEqual([{ km_parcourus: '60 000' }]));
});

test('un conflit découvert par un simple rechargement se voit aussi', async () => {
  installer(FICHE);
  const { queryClient } = await ouvrirFiche();
  server.use(
    http.get('*/conducteurs/exams/10/driver-experience/', () =>
      HttpResponse.json({ ...FICHE, km_parcourus: '70 000' }),
    ),
  );
  await act(async () => {
    await queryClient.refetchQueries({ queryKey: ['driver-experience', 10] });
  });
  expect(
    await screen.findByText(/Km parcourus : « 70 000 » enregistré ailleurs/),
  ).toBeVisible();
});

test('fiche vierge : rien d’affirmé, date comprise, et rien ne part sans saisie', async () => {
  // Pour l'API, une date seule vaut « conduite faite ».
  const envois = installer(null);
  suite.onContinuer.mockClear();
  render(<DriverExperienceForm examId={10} suite={suite} />, {
    wrapper: creerEnveloppe().wrapper,
  });
  expect(await screen.findByLabelText('Date de visite')).toHaveValue('');
  expect(useGardeNavigationStore.getState().resteUneSaisie()).toBe(false);
  await continuer();
  await waitFor(() => expect(suite.onContinuer).toHaveBeenCalled());
  expect(envois).toEqual([]);

  await userEvent.type(screen.getByLabelText('Km parcourus'), '50 000');
  await continuer();
  await waitFor(() => expect(envois).toEqual([{ km_parcourus: '50 000' }]));
});

test('une fiche qui ne se charge pas ne montre pas un formulaire vide', async () => {
  installer(null);
  server.use(
    http.get('*/conducteurs/exams/10/driver-experience/', () =>
      HttpResponse.json({}, { status: 500 }),
    ),
  );
  render(<DriverExperienceForm examId={10} suite={suite} />, {
    wrapper: creerEnveloppe().wrapper,
  });
  expect(
    await screen.findByText(/fiche de conduite n'a pas pu être chargée/),
  ).toBeVisible();
  expect(screen.queryByLabelText('Km parcourus')).not.toBeInTheDocument();
});

test('des accidents en cours de modification retiennent sur l’étape', async () => {
  const envois = installer(null);
  suite.onContinuer.mockClear();
  render(
    <DriverExperienceForm
      examId={10}
      suite={suite}
      saisieAccidents={({ onDone }) => (
        <button type="button" onClick={() => onDone(false)}>
          Annuler
        </button>
      )}
    />,
    { wrapper: creerEnveloppe().wrapper },
  );
  await userEvent.click(
    await screen.findByRole('button', { name: 'Modifier les accidents' }),
  );
  await continuer();
  expect(
    await screen.findByText('Enregistrez ou annulez d’abord les accidents.'),
  ).toBeVisible();
  expect(envois).toHaveLength(0);

  await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
  await userEvent.type(screen.getByLabelText('Km parcourus'), '50 000');
  expect(suite.onContinuer).not.toHaveBeenCalled();
  await continuer();
  await waitFor(() => expect(envois).toHaveLength(1));
});
