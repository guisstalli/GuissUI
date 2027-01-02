import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import { QueryWrapper } from '@/testing/query-wrapper';
import { rtlRender } from '@/testing/test-utils';

import { Can, type CanProps } from '../can';

const etat = vi.hoisted(() => ({ role: 'DOCTEUR' }));
vi.mock('@/lib/auth', () => ({
  useUser: () => ({
    user: { id: '1', name: 'A', email: 'a@exemple.sn', role: etat.role },
  }),
}));

const CAPACITES = `${env.API_URL}/users/me/capabilities/`;
const jamaisDeReponse = () =>
  server.use(http.get(CAPACITES, () => new Promise(() => undefined)));
const avecDroits = (...capabilities: string[]) =>
  server.use(
    http.get(CAPACITES, () =>
      HttpResponse.json({ capabilities, is_superuser: false }),
    ),
  );

const afficher = (props: Omit<CanProps, 'children'>) =>
  rtlRender(
    <QueryWrapper>
      <Can {...props}>
        <button type="button">Supprimer</button>
      </Can>
    </QueryWrapper>,
  );

// jsdom ne lit pas Tailwind : c'est `invisible` qui cache le bouton.
const boutonCache = () =>
  screen.queryByText('Supprimer', { selector: '.invisible *' });
const boutonMontre = () =>
  screen.queryByText('Supprimer', { selector: ':not(.invisible *)' });

beforeEach(() => {
  etat.role = 'DOCTEUR';
});

describe('Can, selon la réponse du serveur', () => {
  test('en attente : la place est gardée, mais vide', () => {
    jamaisDeReponse();
    afficher({ permission: 'patients:delete' });
    expect(boutonCache()).toBeInTheDocument();
    expect(boutonMontre()).not.toBeInTheDocument();
  });

  test("en attente, sans le rôle : ni place, ni refus annoncé d'avance", () => {
    etat.role = 'TECHNICIEN';
    jamaisDeReponse();
    afficher({ permission: 'patients:delete', fallback: 'Refusé' });
    expect(screen.queryByText('Supprimer')).not.toBeInTheDocument();
    expect(screen.queryByText('Refusé')).not.toBeInTheDocument();
  });

  test('en attente, une page peut dire ce qui se passe', () => {
    jamaisDeReponse();
    afficher({ permission: 'patients:delete', attente: 'Un instant' });
    expect(screen.getByText('Un instant')).toBeInTheDocument();
    expect(screen.queryByText('Supprimer')).not.toBeInTheDocument();
  });

  test('droit accordé : le bouton se montre', async () => {
    avecDroits('patients.delete');
    afficher({ permission: 'patients:delete' });
    await waitFor(() => expect(boutonMontre()).toBeInTheDocument());
  });

  test('droit retiré : le bouton disparaît, même si le rôle le prévoit', async () => {
    avecDroits('patients.read');
    afficher({ permission: 'patients:delete', fallback: 'Refusé' });
    expect(await screen.findByText('Refusé')).toBeInTheDocument();
    expect(screen.queryByText('Supprimer')).not.toBeInTheDocument();
  });

  test('panne : le rôle sert de repli, l’API décidera', async () => {
    server.use(http.get(CAPACITES, () => HttpResponse.error()));
    afficher({ permission: 'patients:delete' });
    await waitFor(() => expect(boutonMontre()).toBeInTheDocument());
  });

  test('un droit que le serveur n’arbitre pas n’attend rien', () => {
    jamaisDeReponse();
    afficher({ permission: 'analytics:view' });
    expect(boutonMontre()).toBeInTheDocument();
  });

  test.each([
    ['any', true],
    ['all', false],
  ] as const)('plusieurs droits, mode %s', async (mode, visible) => {
    avecDroits('patients.read');
    afficher({
      permissions: ['patients:view', 'patients:delete'],
      mode,
      fallback: 'Refusé',
    });
    await (visible
      ? waitFor(() => expect(boutonMontre()).toBeInTheDocument())
      : screen.findByText('Refusé'));
  });
});
