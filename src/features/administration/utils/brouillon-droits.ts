import type { PermissionGroup } from '../types/schemas';

/** Un changement pas encore enregistré : un droit ou un membre, dans un groupe. */
export type Changement = {
  groupe: number;
  ajout: boolean;
} & ({ droit: string } | { membre: number });

const memeCible = (a: Changement, b: Changement): boolean => {
  if (a.groupe !== b.groupe) return false;
  if ('droit' in a) return 'droit' in b && a.droit === b.droit;
  return 'membre' in b && a.membre === b.membre;
};

/** Ajoute le changement ; revenir en arrière l'efface du brouillon. */
export const basculer = (
  brouillon: Changement[],
  changement: Changement,
): Changement[] => {
  const reste = brouillon.filter((autre) => !memeCible(autre, changement));
  return reste.length < brouillon.length ? reste : [...brouillon, changement];
};

const avecDelta = <T>(depart: T[], ajouts: T[], retraits: T[]): T[] => [
  ...depart.filter((x) => !retraits.includes(x)),
  ...ajouts.filter((x) => !depart.includes(x)),
];

/** Le groupe tel qu'il sera une fois ses changements enregistrés. */
export const appliquer = (
  groupe: PermissionGroup,
  brouillon: Changement[],
): PermissionGroup => {
  const siens = brouillon.filter((c) => c.groupe === groupe.id);
  const droits = (ajout: boolean) =>
    siens.flatMap((c) => ('droit' in c && c.ajout === ajout ? [c.droit] : []));
  const membres = (ajout: boolean) =>
    siens.flatMap((c) =>
      'membre' in c && c.ajout === ajout ? [c.membre] : [],
    );
  return {
    ...groupe,
    capabilities: avecDelta(groupe.capabilities, droits(true), droits(false)),
    user_ids: avecDelta(groupe.user_ids, membres(true), membres(false)),
  };
};

/** Droits qu'un compte tient de ses groupes, sans ceux de son rôle. */
const droitsParGroupes = (
  groupes: PermissionGroup[],
  compte: number,
): Set<string> =>
  new Set(
    groupes
      .filter(({ user_ids }) => user_ids.includes(compte))
      .flatMap(({ capabilities }) => capabilities),
  );

/** Par compte touché, ce que ses groupes lui donnent en plus ou en moins. */
export const personnesConcernees = (
  groupes: PermissionGroup[],
  brouillon: Changement[],
): { compte: number; gagnes: string[]; perdus: string[] }[] => {
  const apres = groupes.map((groupe) => appliquer(groupe, brouillon));
  const comptes = new Set(
    [...groupes, ...apres].flatMap(({ user_ids }) => user_ids),
  );
  return [...comptes].flatMap((compte) => {
    const avant = droitsParGroupes(groupes, compte);
    const ensuite = droitsParGroupes(apres, compte);
    const gagnes = [...ensuite].filter((code) => !avant.has(code));
    const perdus = [...avant].filter((code) => !ensuite.has(code));
    return gagnes.length + perdus.length > 0
      ? [{ compte, gagnes, perdus }]
      : [];
  });
};
