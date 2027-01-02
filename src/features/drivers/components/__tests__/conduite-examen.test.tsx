import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';

import type { Driver } from '../../types/schemas';
import {
  avisPermis,
  PermisConducteur,
  SaisieAccidents,
} from '../conduite-examen';

const CONDUCTEUR = {
  id: 4,
  patient: { date_de_naissance: '1985-03-14' },
  type_permis: 'Leger',
  date_delivrance_permis: '2008-05-10',
  date_peremption_permis: '2031-06-13',
  nombre_accidents: 1,
  corporel_dommage: null,
  materiel_dommage: null,
} as unknown as Driver;

const servir = (conducteur: unknown) =>
  server.use(
    http.get('*/conducteurs/4/', () =>
      conducteur
        ? HttpResponse.json(conducteur)
        : HttpResponse.json({}, { status: 500 }),
    ),
  );

describe('avisPermis', () => {
  it('ne dit rien d’un permis en règle', () => {
    expect(avisPermis(CONDUCTEUR, '2026-10-26')).toEqual([]);
  });
  it('signale un permis expiré, et un permis délivré avant 18 ans', () => {
    expect(
      avisPermis(
        {
          ...CONDUCTEUR,
          date_peremption_permis: '2025-06-13',
          date_delivrance_permis: '2003-03-13',
        },
        '2026-10-26',
      ),
    ).toEqual([
      'Permis expiré le 13/06/2025.',
      'Permis délivré avant 18 ans : vérifiez la date dans la fiche.',
    ]);
  });
  it('le jour des 18 ans est accepté', () => {
    expect(
      avisPermis(
        { ...CONDUCTEUR, date_delivrance_permis: '2003-03-14' },
        '2026-10-26',
      ),
    ).toEqual([]);
  });
});

it('rappelle le permis en lecture, avec le lien vers la fiche', async () => {
  servir(CONDUCTEUR);
  render(<PermisConducteur driverId={4} />, { wrapper: QueryWrapper });
  expect(await screen.findByText('Léger')).toBeVisible();
  expect(screen.getByText('10/05/2008')).toBeVisible();
  expect(
    screen.getByRole('link', { name: 'Modifier dans la fiche' }),
  ).toHaveAttribute('href', '/conducteurs/4');
});

it('dit que le permis n’a pas pu être chargé', async () => {
  servir(null);
  render(<PermisConducteur driverId={4} />, { wrapper: QueryWrapper });
  expect(
    await screen.findByText("Le permis n'a pas pu être chargé."),
  ).toBeVisible();
});

it('accidents : un dommage « Oui » exige sa précision, puis la fiche est corrigée', async () => {
  servir(CONDUCTEUR);
  const envois: unknown[] = [];
  server.use(
    http.patch('*/conducteurs/4/accidents/', async ({ request }) => {
      envois.push(await request.json());
      return HttpResponse.json({});
    }),
  );
  const onDone = vi.fn();
  render(<SaisieAccidents driverId={4} onDone={onDone} />, {
    wrapper: QueryWrapper,
  });
  const groupe = await screen.findByRole('radiogroup', {
    name: 'Dommage corporel',
  });
  const reponse = (nom: string) =>
    within(groupe).getByRole('radio', { name: nom });
  await userEvent.click(reponse('Oui'));
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(
    await screen.findByText("Choisissez la durée de l'ITT."),
  ).toBeVisible();
  expect(envois).toHaveLength(0);

  await userEvent.click(reponse('Non'));
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
  expect(envois[0]).toMatchObject({
    nombre_accidents: 1,
    corporel_dommage: false,
    materiel_dommage: null,
  });
});
