'use client';

import { CarnetAssistant } from '@/features/ai-reports/components/carnet/carnet-assistant';
import { useActiveSites } from '@/features/sites/api/get-active-sites';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

/** Le carnet, avec les sites à choisir et les droits de la personne. */
export function Carnet({ conversationId }: { conversationId?: number }) {
  const sites = useActiveSites();
  const litLesChiffres = useHasCapability(CAPABILITY.ANALYTICS_READ);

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
