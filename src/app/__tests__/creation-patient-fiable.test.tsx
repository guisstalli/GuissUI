/**
 * Un renvoi ne doit pas créer une deuxième fiche, et une fiche ressemblante
 * doit être proposée sans bloquer la création.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useNotifications } from '@/components/ui/notifications';
import { env } from '@/config/env';
import { useCreateDriver } from '@/features/drivers/api/create-driver';
import { useCreatePatient } from '@/features/patients/api/create-patient';
import { NewPatientModal } from '@/features/patients/components/new-patient-modal';
import { PatientCandidatsHint } from '@/features/patients/components/patient-candidats-hint';
import { server } from '@/testing/mocks/server';

const enveloppe = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);
const CANDIDATS = `${env.API_URL}/depistage/patients/candidats/`;
const candidat = (surcharge = {}) => ({
  id: 7,
  numero_identifiant: 'P-7',
  name: 'Awa',
  last_name: 'Essai',
  annee_naissance: 1990,
  sexe: 'F',
  site: 'Thiès',
  examens: 2,
  dernier_examen: null,
  force: 'faible',
  raisons: ['nom'],
  ...surcharge,
});
const identite = {
  name: 'Awa',
  last_name: 'Essai',
  date_de_naissance: '1990-01-01',
};

const annonces = vi.fn();
beforeEach(() => {
  annonces.mockClear();
  useNotifications.setState({ notifications: [], addNotification: annonces });
});

describe.each([
  ['patient', '/depistage/patients/create/', useCreatePatient],
  ['conducteur', '/conducteurs/create/', useCreateDriver],
])('identifiant d’envoi — %s', (_nom, chemin, useCreer) => {
  it('reste le même au renvoi, change après succès', async () => {
    const cles: (string | null)[] = [];
    let reponses = [
      () => HttpResponse.error(),
      () => HttpResponse.json({ message: 'panne' }, { status: 503 }),
      () => HttpResponse.json({ id: 1 }, { status: 201 }),
      () => HttpResponse.json({ id: 2 }, { status: 201 }),
    ];
    server.use(
      http.get(`${env.API_URL}/auth/me/`, () =>
        HttpResponse.json({}, { status: 401 }),
      ),
      http.post(`${env.API_URL}${chemin}`, ({ request }) => {
        cles.push(request.headers.get('Idempotency-Key'));
        const [suivante, ...reste] = reponses;
        reponses = reste;
        return suivante();
      }),
    );
    const { result } = renderHook(() => useCreer(), { wrapper: enveloppe });
    const envoyer = result.current.mutateAsync as (d: unknown) => Promise<any>;

    await expect(envoyer({ ...identite })).rejects.toThrow();
    expect(annonces).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Pas de réponse du serveur' }),
    );
    await expect(envoyer({ ...identite })).rejects.toThrow();
    await envoyer({ ...identite });
    await envoyer({ ...identite });

    expect(cles[0]).toBeTruthy();
    expect(cles.slice(0, 3)).toEqual([cles[0], cles[0], cles[0]]);
    expect(cles[3]).not.toBe(cles[0]);
  });
});

describe('« Ce patient existe peut-être déjà »', () => {
  it('propose d’ouvrir la fiche sans désactiver la création', async () => {
    const recu = vi.fn();
    server.use(
      http.post(CANDIDATS, async ({ request }) => {
        recu(await request.json());
        return HttpResponse.json({ candidats: [candidat()] });
      }),
    );
    render(
      <NewPatientModal
        open
        onOpenChange={vi.fn()}
        selecteurSite={() => null}
      />,
      {
        wrapper: enveloppe,
      },
    );
    await userEvent.click(screen.getByText('Patient adulte'));
    await userEvent.click(screen.getByRole('button', { name: /continuer/i }));
    await userEvent.type(screen.getByPlaceholderText('Entrez le nom'), 'Essai');
    await userEvent.type(
      screen.getByPlaceholderText('Entrez le prénom'),
      'Awa',
    );
    // La date n'est plus inventée : la recherche attend qu'elle soit saisie.
    fireEvent.change(screen.getByLabelText(/date de naissance/i), {
      target: { value: '1990-05-12' },
    });

    const lien = await screen.findByRole(
      'link',
      { name: /ouvrir la fiche/i },
      { timeout: 4000 },
    );
    expect(lien).toHaveAttribute('href', '/patients/7');
    expect(lien).toHaveAttribute('target', '_blank');
    expect(
      screen.getByRole('button', { name: /créer le patient/i }),
    ).toBeEnabled();
    // Une seule recherche malgré la frappe : chacune est inscrite au journal.
    expect(recu).toHaveBeenCalledTimes(1);
    expect(recu.mock.calls[0][0]).toMatchObject({
      name: 'Awa',
      last_name: 'Essai',
    });
  }, 15_000);

  it.each([
    ['aucune ressemblance', () => HttpResponse.json({ candidats: [] })],
    ['droit manquant', () => HttpResponse.json({}, { status: 403 })],
    ['ancienne API', () => HttpResponse.json({}, { status: 404 })],
    ['limite atteinte', () => HttpResponse.json({}, { status: 429 })],
    [
      'téléphone seul, déjà annoncé sous son champ',
      () =>
        HttpResponse.json({
          candidats: [candidat({ force: 'forte', raisons: ['téléphone'] })],
        }),
    ],
  ])('reste muette : %s', async (_nom, repondre) => {
    const appel = vi.fn();
    server.use(
      http.post(CANDIDATS, () => {
        appel();
        return repondre();
      }),
    );
    const { container } = render(<PatientCandidatsHint {...identite} />, {
      wrapper: enveloppe,
    });
    await waitFor(() => expect(appel).toHaveBeenCalled());
    await new Promise((suite) => setTimeout(suite, 50));
    expect(container).toBeEmptyDOMElement();
    expect(annonces).not.toHaveBeenCalled();
  });
});
