import { http, HttpResponse } from 'msw';

import { env } from '@/config/env';
import type { AuthUser } from '@/lib/auth';
import type { Role } from '@/lib/authorization';

import { server } from './mocks/server';

const LECTURE = ['patients.read', 'exams.read'];
const MEDICAL = [
  'patients.write',
  'patients.delete',
  'exams.create',
  'exams.technical.write',
  'exams.clinical.write',
  'exams.conclusion.write',
];

const ACTIVITE = ['appointments.manage', 'events.manage', 'config.view'];

/** Droits par défaut de chaque rôle (`apps/users/capabilities.py`), IA exclue. */
const CAPACITES: Partial<Record<Role, string[]>> = {
  ADMIN: [
    'analytics.admin',
    'security.audit.view',
    'logs.reads.view',
    'users.manage',
    'permissions.manage',
    'quality.signal',
    'billing.view',
    'billing.manage',
    'events.manage',
    'config.view',
    'config.manage',
    'notifications.reglages',
  ],
  STAFF: [
    ...LECTURE,
    ...ACTIVITE,
    'patients.write',
    'patients.delete',
    'exams.create',
    'billing.view',
    'billing.manage',
    'notifications.appels',
  ],
  DOCTEUR: [
    ...LECTURE,
    ...MEDICAL,
    ...ACTIVITE,
    'billing.view',
    'notifications.appels',
  ],
  TECHNICIEN: [
    ...LECTURE,
    'patients.write',
    'exams.create',
    'exams.technical.write',
  ],
  DATA_ENTRY: [...LECTURE, ...MEDICAL, 'config.view'],
};

let role: Role = 'DOCTEUR';

/**
 * Personne connectée, à brancher ainsi :
 *
 *   vi.mock('@/lib/auth', () => import('@/testing/profil-de-test'));
 */
export const useUser = (): { user: AuthUser; isLoading: boolean } => ({
  user: { id: '1', email: 'test@exemple.test', name: 'Essai', role },
  isLoading: false,
});

/** Donne à la personne un rôle ET les capacités que le serveur lui rend. */
export function seConnecter(nouveau: Role) {
  role = nouveau;
  server.use(
    http.get(`${env.API_URL}/users/me/capabilities/`, () =>
      HttpResponse.json({
        capabilities: CAPACITES[nouveau] ?? [],
        is_superuser: nouveau === 'SUPERUSER',
      }),
    ),
  );
}
