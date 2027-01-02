'use client';

import { CarnetAssistant } from '@/features/ai-reports/components/carnet/carnet-assistant';
import { useActiveSites } from '@/features/sites/api/get-active-sites';
import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';

/** Le carnet, avec les sites à choisir et les droits de la personne. */
export function Carnet({ conversationId }: { conversationId?: number }) {
  const sites = useActiveSites();
  const { user } = useUser();
  // `analytics.read` ne figure pas dans les capacités que rend le serveur.
  const litLesChiffres = hasPermission(user, 'analytics:view');

  return (
    <CarnetAssistant
      conversationId={conversationId}
      sites={(sites.data ?? []).flatMap(({ id, libelle }) =>
        id === undefined ? [] : [{ id, libelle }],
      )}
      litLesChiffres={litLesChiffres}
    />
  );
}
