'use client';

import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { classeChamp } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';

import { useSetAccesApplication } from '../../api/set-acces-application';
import type { ApplicationDuCompte } from '../../types/compte';

interface AccesApplicationProps {
  userId: number;
  application: ApplicationDuCompte;
  modifiable: boolean;
}

const AUCUN = 'Aucun accès';

/** Choisir n'enregistre pas : un accès se donne après une question. */
export function AccesApplication({
  userId,
  application,
  modifiable,
}: AccesApplicationProps) {
  const id = useId();
  const { addNotification } = useNotifications();
  const actuel = application.acces ?? '';
  const [choix, setChoix] = useState<string | null>(null);
  const { mutate, isPending } = useSetAccesApplication({
    onSuccess: () => {
      setChoix(null);
      addNotification({ type: 'success', title: 'Accès enregistré' });
    },
  });
  const change = choix !== null && choix !== actuel;
  const libelle = (code: string) =>
    application.choix.find((c) => c.code === code)?.libelle ?? AUCUN;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="font-medium">
        {application.nom}
      </label>
      <select
        id={id}
        value={choix ?? actuel}
        disabled={!modifiable || isPending}
        onChange={(e) => setChoix(e.target.value)}
        className={classeChamp}
      >
        <option value="">{AUCUN}</option>
        {application.choix.map((c) => (
          <option key={c.code} value={c.code}>
            {c.libelle}
          </option>
        ))}
      </select>
      {change && (
        <div
          role="group"
          aria-label={`Changer l'accès : ${application.nom}`}
          className="flex flex-wrap items-center gap-2"
        >
          <span className="min-w-0 flex-1">
            {choix
              ? `Donner l'accès « ${libelle(choix)} » ?`
              : "Retirer l'accès ?"}
          </span>
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() => setChoix(null)}
          >
            Non, garder
          </Button>
          <Button
            variant={choix ? 'default' : 'destructive'}
            disabled={isPending}
            onClick={() =>
              mutate({
                id: userId,
                application: application.code,
                acces: choix || null,
              })
            }
          >
            {choix ? "Donner l'accès" : 'Retirer'}
          </Button>
        </div>
      )}
    </div>
  );
}
