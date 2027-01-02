import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { AdminDashboard } from '../types/schemas';

/** Chiffres des 7 derniers jours. */
export const getAdminDashboardQueryOptions = () =>
  queryOptions<AdminDashboard>({
    queryKey: ['admin-dashboard'],
    queryFn: () =>
      api.get('/analytics/admin-dashboard/', { params: { days: 7 } }),
  });

export const useAdminDashboard = () =>
  useQuery(getAdminDashboardQueryOptions());
