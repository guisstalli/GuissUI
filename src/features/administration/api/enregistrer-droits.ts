import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type { PermissionGroup } from '../types/schemas';
import { appliquer, type Changement } from '../utils/brouillon-droits';

import {
  getPermissionGroups,
  PERMISSION_GROUPS_QUERY_KEY,
} from './get-permission-groups';

const pareil = <T>(a: T[], b: T[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

/**
 * Enregistre le brouillon, groupe par groupe : l'API n'a pas de route pour un
 * lot. Chaque route REMPLACE la liste entière ; on relit donc les groupes juste
 * avant, pour ne pas effacer ce qu'une autre personne vient de changer.
 *
 * `onEnregistre` reçoit les changements passés au fur et à mesure : après un
 * échec, seul le reste demeure au brouillon.
 */
export const enregistrerDroits = async ({
  brouillon,
  onEnregistre,
}: {
  brouillon: Changement[];
  onEnregistre: (faits: Changement[]) => void;
}): Promise<void> => {
  const silencieux = { silentErrors: true, silentForbidden: true };
  const groupes: PermissionGroup[] = await getPermissionGroups();

  for (const id of new Set(brouillon.map(({ groupe }) => groupe))) {
    const siens = brouillon.filter(({ groupe }) => groupe === id);
    const groupe = groupes.find((g) => g.id === id);
    if (!groupe) {
      throw new Error(
        "Un des groupes n'existe plus. Annulez les changements et recommencez.",
      );
    }
    const voulu = appliquer(groupe, siens);
    const membres = siens.filter((c) => 'membre' in c);
    const droits = siens.filter((c) => 'droit' in c);

    const poserMembres = async () => {
      if (membres.length === 0) return;
      if (!pareil(voulu.user_ids, groupe.user_ids)) {
        await api.put(
          `/users/permission-groups/${id}/users/`,
          { user_ids: voulu.user_ids },
          silencieux,
        );
      }
      onEnregistre(membres);
    };
    const poserDroits = async () => {
      if (droits.length === 0) return;
      if (!pareil(voulu.capabilities, groupe.capabilities)) {
        await api.put(
          `/users/permission-groups/${id}/capabilities/`,
          { capability_codes: voulu.capabilities },
          silencieux,
        );
      }
      onEnregistre(droits);
    };

    // L'API juge chaque ajout sur l'état du moment : ce qui retire passe avant
    // ce qui ajoute, sinon elle refuserait un résultat pourtant permis.
    const etapes = droits.some(({ ajout }) => !ajout)
      ? [poserDroits, poserMembres]
      : [poserMembres, poserDroits];
    for (const etape of etapes) await etape();
  }
};

export const useEnregistrerDroits = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: enregistrerDroits,
    // Même après un échec : une partie a pu passer.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: PERMISSION_GROUPS_QUERY_KEY }),
  });
};
