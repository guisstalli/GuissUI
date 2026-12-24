'use client';

import { useId } from 'react';

import { useNotifications } from '@/components/ui/notifications';

import { useSetAccesApplication } from '../../api/set-acces-application';
import type { ApplicationDuCompte } from '../../types/compte';

interface AccesApplicationProps {
  userId: number;
  application: ApplicationDuCompte;
  modifiable: boolean;
}

export function AccesApplication({
  userId,
  application,
  modifiable,
}: AccesApplicationProps) {
  const id = useId();
  const { addNotification } = useNotifications();
  const { mutate, isPending, variables } = useSetAccesApplication({
    onSuccess: () =>
      addNotification({ type: 'success', title: 'Accès enregistré' }),
  });
  const affiche = isPending ? variables.acces : application.acces;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="font-medium">
        {application.nom}
      </label>
      <select
        id={id}
        value={affiche ?? ''}
        disabled={!modifiable || isPending}
        onChange={(e) =>
          mutate({
            id: userId,
            application: application.code,
            acces: e.target.value || null,
          })
        }
        className="focus:ring-ring/50 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm outline-none focus:border-ring focus:ring disabled:opacity-50"
      >
        <option value="">Aucun accès</option>
        {application.choix.map((c) => (
          <option key={c.code} value={c.code}>
            {c.libelle}
          </option>
        ))}
      </select>
    </div>
  );
}
