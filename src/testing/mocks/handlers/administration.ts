import { HttpResponse, http } from 'msw';

import { env } from '@/config/env';
import type { MyCapabilities } from '@/lib/capabilities';

export const mockMyCapabilities: MyCapabilities = {
  capabilities: [
    'ai.chat.access',
    'analytics.admin',
    'security.audit.view',
    'permissions.manage',
    'users.manage',
    'ai.reports.view',
  ],
  is_superuser: false,
};

export const mockMyCapabilitiesSuperuser: MyCapabilities = {
  capabilities: [],
  is_superuser: true,
};

export const mockMyCapabilitiesEmpty: MyCapabilities = {
  capabilities: [],
  is_superuser: false,
};

export const administrationHandlers = [
  http.get(`${env.API_URL}/users/me/capabilities/`, () =>
    HttpResponse.json(mockMyCapabilities),
  ),
];
