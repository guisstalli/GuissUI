import { HttpResponse, http } from 'msw';

import { env } from '@/config/env';

import { networkDelay } from '../utils';

export const aiInsightsHandlers = [
  http.get(`${env.API_URL}/ai-reports/insights/proposals/`, async () => {
    await networkDelay();
    return HttpResponse.json({
      count: 0,
      next: null,
      previous: null,
      results: [],
    });
  }),
];
