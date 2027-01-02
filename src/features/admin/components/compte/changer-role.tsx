'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { useNotifications } from '@/components/ui/notifications';
import { getRoleLabel, type Role } from '@/lib/authorization';
import { nomDuCompte } from '@/lib/comptes';

import { useCompte } from '../../api/get-compte';
import { useUpdateCompte } from '../../api/update-compte';

interface ChangerRoleProps {
  compte: {
    id: number;
    email: string;
    role: string;
    user_profile?: { first_name?: string; last_name?: string } | null;
  };
  onClose: () => void;
  onChange?: () => void;
}

/** Le nouveau rôle se choisit, se relit, puis s'enregistre. */
export function ChangerRole({ compte, onClose, onChange }: ChangerRoleProps) {
  const { addNotification } = useNotifications();
  const { data: fiche, isPending, isError, refetch } = useCompte(compte.id);
  const [nouveau, setNouveau] = useState('');
  const [essai, setEssai] = useState(false);
  const nom = nomDuCompte(compte);
  const libelle = (role: string) => getRoleLabel(role as Role);

  const changement = useUpdateCompte({
    onSuccess: () => {
      addNotification({
        type: 'success',
        title: `${nom} : rôle ${libelle(nouveau)}`,
      });
      onChange?.();
      onClose();
    },
  });

  // L'API rend le rôle actuel, puis ceux que cette personne peut donner.
  const choix = (fiche?.roles_possibles ?? [])
    .filter(({ code }) => code !== compte.role)
    .map(({ code }) => ({ valeur: code, libelle: libelle(code) }));

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onClose()}>
      <DialogContent className="max-h-dvh max-w-[560px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Changer le rôle de {nom}</DialogTitle>
          <DialogDescription className="sr-only">
            Rôle actuel, nouveau rôle, puis ce que le changement entraîne.
          </DialogDescription>
        </DialogHeader>
        {isPending ? (
          <p role="status" className="text-sm text-muted-foreground">
            Chargement des rôles possibles…
          </p>
        ) : isError ? (
          <div role="alert" className="space-y-3 text-sm">
            <p>Les rôles possibles n&apos;ont pas pu être chargés.</p>
            <Button variant="outline" onClick={() => refetch()}>
              Réessayer
            </Button>
          </div>
        ) : choix.length === 0 ? (
          <p className="text-sm">
            Vous ne pouvez pas changer le rôle de ce compte. Adressez-vous à un
            super-utilisateur.
          </p>
        ) : (
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!nouveau) setEssai(true);
              else {
                changement.mutate({ id: compte.id, data: { role: nouveau } });
              }
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium">Rôle actuel</span>
                <span className="flex h-9 items-center">
                  {libelle(compte.role)}
                </span>
              </div>
              <ChampSaisie
                libelle="Nouveau rôle"
                obligatoire
                valeur={nouveau}
                onChange={setNouveau}
                options={choix}
                erreur={
                  essai && !nouveau ? 'Choisissez le nouveau rôle.' : undefined
                }
              />
            </div>
            {nouveau && (
              <div
                role="status"
                className="rounded-lg border-l-[3px] border-l-warning bg-warning-subtle px-3 py-2 text-[13px] text-warning"
              >
                <p className="font-semibold">
                  {nom} passe de {libelle(compte.role)} à {libelle(nouveau)}.
                </p>
                <ul className="mt-1 list-disc pl-4">
                  <li>
                    Les droits du rôle {libelle(nouveau)} remplacent ceux du
                    rôle {libelle(compte.role)}, tout de suite.
                  </li>
                  <li>Ses groupes de droits ne changent pas.</li>
                  <li>
                    Cette personne sera déconnectée et devra se reconnecter.
                  </li>
                </ul>
              </div>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={changement.isPending}
                onClick={onClose}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={changement.isPending}>
                Changer le rôle
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
