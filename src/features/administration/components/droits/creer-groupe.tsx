'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { useNotifications } from '@/components/ui/notifications';
import { pourRecherche } from '@/lib/comptes';

import { useCreatePermissionGroup } from '../../api/create-permission-group';
import type { PermissionGroup } from '../../types/schemas';

const refusDuNom = (nom: string, groupes: PermissionGroup[]): string => {
  const cherche = pourRecherche(nom);
  if (!cherche) return 'Écrivez le nom du groupe.';
  if (/^role\s*:/.test(cherche)) {
    return '« Rôle : » est réservé aux groupes des rôles.';
  }
  return groupes.some(({ name }) => pourRecherche(name) === cherche)
    ? 'Un groupe porte déjà ce nom.'
    : '';
};

interface CreerGroupeProps {
  groupes: PermissionGroup[];
  onCree: (groupe: PermissionGroup) => void;
}

/** Un groupe naît avec un nom seul ; ses droits se cochent ensuite. */
export function CreerGroupe({ groupes, onCree }: CreerGroupeProps) {
  const { addNotification } = useNotifications();
  const [ouvert, setOuvert] = useState(false);
  const [nom, setNom] = useState('');
  const [essai, setEssai] = useState(false);
  const fermer = () => {
    setOuvert(false);
    setNom('');
    setEssai(false);
  };
  const { mutate, isPending } = useCreatePermissionGroup({
    onSuccess: (groupe) => {
      addNotification({ type: 'success', title: 'Groupe créé, sans droit' });
      fermer();
      onCree(groupe);
    },
  });
  const refus = refusDuNom(nom, groupes);

  if (!ouvert) {
    return (
      <Button
        variant="link"
        className="justify-start px-0"
        onClick={() => setOuvert(true)}
      >
        <Plus aria-hidden="true" />
        Créer un groupe
      </Button>
    );
  }
  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (refus) setEssai(true);
        else mutate({ name: nom.trim() });
      }}
    >
      <ChampSaisie
        libelle="Nom du groupe"
        valeur={nom}
        onChange={setNom}
        maxLength={60}
        obligatoire
        erreur={(essai && refus) || undefined}
      />
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={fermer}
        >
          Annuler
        </Button>
        <Button type="submit" disabled={isPending}>
          Créer
        </Button>
      </div>
    </form>
  );
}
