import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';

/** Fournisseur React Query minimal pour les tests de formulaires qui contiennent un champ dictable (le micro lit sa configuration). */
export function QueryWrapper({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
