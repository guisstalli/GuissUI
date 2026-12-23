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
  render(<DriverExperienceForm examId={10} />, { wrapper });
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
