import { http, HttpResponse } from 'msw';

import { env } from '@/config/env';
import type { Role } from '@/lib/authorization';

/** Un compte de `/users/`, au nom inventé. */
export const compteDeTest = (
  id: number,
  role: Role,
  prenom: string,
  surcharge: Record<string, unknown> = {},
) => ({
  id,
  email: `${prenom}@exemple.test`.toLowerCase(),
  role,
  is_active: true,
  user_profile: { first_name: prenom, last_name: 'Essai' },
  ...surcharge,
});

/** Réponse paginée de Django. */
export const pageDeTest = <T>(results: T[], count = results.length) => ({
  count,
  next: null,
  previous: null,
  results,
});

export const listeDesComptes = (comptes: unknown[]) =>
  http.get(`${env.API_URL}/users/`, () =>
    HttpResponse.json(pageDeTest(comptes)),
  );
