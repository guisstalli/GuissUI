import type { QueryClient } from '@tanstack/react-query';

/** La liste, la fiche et les totaux changent ensemble. */
export const rafraichirFactures = (client: QueryClient) =>
  Promise.all([
    client.invalidateQueries({ queryKey: ['factures'] }),
    client.invalidateQueries({ queryKey: ['facture-stats'] }),
  ]);
