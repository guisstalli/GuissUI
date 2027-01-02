import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import {
  EXAMEN_ADULTE,
  EXAMEN_ENFANT,
  PATIENT,
} from '@/features/exams/hooks/__tests__/serveur-examen';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';

import { PartagePage } from '../_partage-page';

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '10' }),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/app/_shell', () => ({
  AppShell: ({ title, children }: { title: string; children: ReactNode }) => (
    <>
      <h1>{title}</h1>
      {children}
    </>
  ),
}));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({ user: { id: '7', role: 'DOCTEUR' } }),
}));

function ouvrir(
  examen: object,
  {
    type = 'adulte',
    droits = ['patients.egress'],
    statut = 200,
  }: { type?: 'adulte' | 'enfant'; droits?: string[]; statut?: number } = {},
) {
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({ capabilities: droits, is_superuser: false }),
    ),
    http.get(`${env.API_URL}/depistage/examens/:type/10/`, () =>
      HttpResponse.json(examen, { status: statut }),
    ),
  );
  render(<PartagePage type={type} />, { wrapper: QueryWrapper });
}
const TERMINE = { ...EXAMEN_ADULTE, is_completed: true };
const formulaire = () =>
  screen.queryByRole('button', { name: 'Créer le lien' });

describe('page « Partager un examen »', () => {
  test('examen terminé : patient, date et site rappelés', async () => {
    ouvrir({ ...TERMINE, site: { id: 1, libelle: 'Thiès' } });
    expect(
      await screen.findByText('Fictif Essai, examen du 01/01/2024 à Thiès'),
    ).toBeInTheDocument();
    expect(formulaire()).toBeInTheDocument();
  });

  test('examen d’un enfant', async () => {
    ouvrir({ ...EXAMEN_ENFANT, is_completed: true }, { type: 'enfant' });
    expect(
      await screen.findByText('Lien de consultation sans compte'),
    ).toBeInTheDocument();
  });

  test.each([
    [
      'conducteur',
      { ...TERMINE, patient: { ...PATIENT, has_driver: true } },
      "L'examen d'un conducteur ne se partage pas.",
    ],
    [
      'examen en cours',
      EXAMEN_ADULTE,
      "Terminez l'examen avant de le partager.",
    ],
  ])('%s : pas de lien', async (_, examen, message) => {
    ouvrir(examen);
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(formulaire()).not.toBeInTheDocument();
  });

  test('sans le droit d’exporter : accès refusé', async () => {
    ouvrir(TERMINE, { droits: ['exams.read'] });
    expect(
      await screen.findByText("Vous n'avez pas accès à cette page"),
    ).toBeInTheDocument();
  });

  test('examen illisible : une erreur, pas une page vide', async () => {
    ouvrir({}, { statut: 500 });
    expect(
      await screen.findByText("L'examen n'a pas pu être chargé."),
    ).toBeInTheDocument();
  });
});
