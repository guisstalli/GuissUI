'use client';

import { Lock } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useNotifications } from '@/components/ui/notifications';
import { Segments } from '@/components/ui/segments/segments';

import { useDeletePermissionGroup } from '../../api/delete-permission-group';
import type { Compte, PermissionGroup } from '../../types/schemas';
import { appliquer, type Changement } from '../../utils/brouillon-droits';
import type { FamilleDroits } from '../../utils/familles-droits';

import { MembresGroupe } from './membres-groupe';
import { PermissionsGroupe } from './permissions-groupe';

function SupprimerGroupe({
  groupe,
  onSupprime,
}: {
  groupe: PermissionGroup;
  onSupprime: () => void;
}) {
  const { addNotification } = useNotifications();
  const [doute, setDoute] = useState(false);
  const { mutate, isPending } = useDeletePermissionGroup({
    onSuccess: () => {
      addNotification({ type: 'success', title: 'Groupe supprimé' });
      onSupprime();
    },
  });
  if (!doute) {
    return (
      <Button variant="outline" onClick={() => setDoute(true)}>
        Supprimer le groupe
      </Button>
    );
  }
  const n = groupe.user_ids.length;
  return (
    <span
      role="group"
      aria-label="Supprimer le groupe"
      className="inline-flex flex-wrap items-center gap-2 text-sm"
    >
      {n === 0
        ? 'Supprimer ce groupe vide ?'
        : `Supprimer ? ${n} membre${n > 1 ? 's perdront' : ' perdra'} les droits donnés par ce groupe.`}
      <Button
        variant="outline"
        disabled={isPending}
        onClick={() => setDoute(false)}
      >
        Non
      </Button>
      <Button
        variant="destructive"
        disabled={isPending}
        onClick={() => mutate(groupe.id)}
      >
        Supprimer
      </Button>
    </span>
  );
}

interface DetailGroupeProps {
  /** Le groupe tel qu'il est enregistré. */
  groupe: PermissionGroup;
  brouillon: Changement[];
  familles: FamilleDroits[];
  comptes: Compte[];
  candidats: Compte[];
  modifiable: boolean;
  onBasculer: (changement: Changement) => void;
  onSupprime: () => void;
  pied: ReactNode;
}

export function DetailGroupe({
  groupe,
  brouillon,
  familles,
  comptes,
  candidats,
  modifiable,
  onBasculer,
  onSupprime,
  pied,
}: DetailGroupeProps) {
  const [vue, setVue] = useState<'permissions' | 'membres'>('permissions');
  const changements = brouillon.filter((c) => c.groupe === groupe.id);
  const futur = appliquer(groupe, brouillon);
  const communs = { groupe: futur, changements, modifiable, onBasculer };

  return (
    <section
      aria-label={groupe.name}
      className="self-start rounded-xl border border-border bg-card"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="break-words text-base font-semibold">{groupe.name}</h2>
          <p className="text-[13px] text-muted-foreground">
            {resumeDuGroupe(futur)}
          </p>
        </div>
        <Segments
          libelle="Contenu du groupe"
          options={[
            { valeur: 'permissions', libelle: 'Permissions' },
            { valeur: 'membres', libelle: 'Membres' },
          ]}
          valeur={vue}
          onChange={setVue}
        />
        {modifiable && !groupe.is_system && (
          <SupprimerGroupe groupe={groupe} onSupprime={onSupprime} />
        )}
      </div>
      {!modifiable && (
        <p className="flex items-center gap-1.5 border-b border-border px-4 py-2 text-[13px] text-muted-foreground">
          <Lock className="size-3.5 shrink-0" aria-hidden="true" />
          Groupe d&apos;un compte de votre rang ou plus haut : lecture seule
          ici.
        </p>
      )}
      {vue === 'permissions' ? (
        <PermissionsGroupe {...communs} familles={familles} />
      ) : (
        <MembresGroupe {...communs} comptes={comptes} candidats={candidats} />
      )}
      {pied}
    </section>
  );
}

const compter = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

/** « 2 membres · 5 droits ». */
export const resumeDuGroupe = ({
  user_ids,
  capabilities,
}: PermissionGroup): string =>
  `${compter(user_ids.length, 'membre')} · ${compter(capabilities.length, 'droit')}`;
