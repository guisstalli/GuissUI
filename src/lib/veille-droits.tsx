'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useNotifications } from '@/components/ui/notifications';
import { useUser } from '@/lib/auth';
import {
  getMyCapabilitiesQueryOptions,
  type MyCapabilities,
  useMyCapabilities,
} from '@/lib/capabilities';
import { surRefusDAcces } from '@/lib/refus-acces';

const empreinte = ({ capabilities, is_superuser }: MyCapabilities): string =>
  JSON.stringify([is_superuser, [...capabilities].sort()]);

/**
 * Prévient quand les droits de la personne changent pendant sa session : à une
 * relecture ordinaire, ou à celle que déclenche un refus du serveur. Les menus
 * et les boutons lisent le même cache, ils se mettent donc à jour seuls.
 */
export function VeilleDroits() {
  const queryClient = useQueryClient();
  const { user } = useUser();
  const userId = user?.id;
  const { data } = useMyCapabilities({ enabled: !!userId });
  const connus = useRef<{ userId: string; empreinte: string } | null>(null);

  useEffect(() => {
    if (!userId || !data) return;
    const avant = connus.current;
    connus.current = { userId, empreinte: empreinte(data) };
    if (
      avant?.userId === userId &&
      avant.empreinte !== connus.current.empreinte
    ) {
      useNotifications.getState().addNotification({
        type: 'info',
        title: 'Vos droits viennent de changer.',
        message: "La page s'est mise à jour.",
      });
    }
  }, [userId, data]);

  useEffect(() => {
    if (!userId) return;
    return surRefusDAcces(async () => {
      const avant = connus.current?.empreinte;
      const lus = await queryClient.fetchQuery({
        ...getMyCapabilitiesQueryOptions(),
        staleTime: 0,
        retry: false,
      });
      const apres = empreinte(lus);
      // Retenu avant l'affichage : le refus l'annonce, pas l'effet ci-dessus.
      connus.current = { userId, empreinte: apres };
      return avant !== undefined && avant !== apres;
    });
  }, [userId, queryClient]);

  return null;
}
