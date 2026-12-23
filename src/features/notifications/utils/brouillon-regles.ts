import type {
  EnvoiRegles,
  GroupeRegles,
  ModificationRegle,
  Regle,
  ReglesNotifications,
  Secours,
} from '../types/regles';

/** Saisie en cours, par-dessus ce que le serveur a enregistré. */
export type BrouillonRegles = {
  regles: Record<string, ModificationRegle>;
  secours: Partial<Secours>;
};

export const BROUILLON_VIDE: BrouillonRegles = { regles: {}, secours: {} };

const memeListe = (a: readonly unknown[], b: readonly unknown[]): boolean =>
  a.length === b.length && a.every((valeur) => b.includes(valeur));

const identifiants = (personnes: Regle['personnes']): number[] =>
  personnes.map((p) => p.id);

/** Ne garde que ce qui diffère vraiment : recocher annule la modification. */
function ecarts(regle: Regle, modification: ModificationRegle) {
  const { active, canaux, moment, permission, personnes } = modification;
  const ids = personnes && identifiants(personnes);
  return {
    ...(active !== undefined && active !== regle.active && { active }),
    ...(canaux && !memeListe(canaux, regle.canaux) && { canaux }),
    ...(moment !== undefined && moment !== regle.moment && { moment }),
    ...(permission !== undefined &&
      permission !== regle.permission && { permission }),
    ...(ids &&
      !memeListe(ids, identifiants(regle.personnes)) && { personnes: ids }),
  };
}

export const appliquerModification = (
  regle: Regle,
  brouillon: BrouillonRegles,
): Regle => ({ ...regle, ...brouillon.regles[regle.type] });

const toutesLesRegles = (groupes: GroupeRegles[]): Regle[] =>
  groupes.flatMap((groupe) => groupe.regles);

/** Corps du PATCH : les seules valeurs changées, ou `null` s'il n'y en a pas. */
export function construireEnvoi(
  serveur: ReglesNotifications,
  brouillon: BrouillonRegles,
): EnvoiRegles | null {
  const regles = toutesLesRegles(serveur.groupes).flatMap((regle) => {
    const modification = brouillon.regles[regle.type];
    if (!modification) return [];
    const changes = ecarts(regle, modification);
    return Object.keys(changes).length > 0
      ? [{ type: regle.type, ...changes }]
      : [];
  });
  const secours = Object.fromEntries(
    Object.entries(brouillon.secours).filter(
      ([cle, valeur]) => serveur.secours[cle as keyof Secours] !== valeur,
    ),
  ) as Partial<Secours>;
  const secoursChange = Object.keys(secours).length > 0;
  if (regles.length === 0 && !secoursChange) return null;
  return { regles, ...(secoursChange && { secours }) };
}

/** Ce qui manque pour qu'une règle active prévienne vraiment quelqu'un. */
export function manqueRegle(regle: Regle): string | null {
  if (!regle.active || regle.indisponible_raison) return null;
  if (regle.canaux.length === 0) return 'Choisissez au moins un canal.';
  const choixDestinataires = regle.permissions_disponibles.length > 0;
  if (choixDestinataires && !regle.permission && regle.personnes.length === 0) {
    return 'Choisissez une permission ou au moins une personne.';
  }
  return null;
}

/** Destinataires à l'écran : le libellé du serveur, sauf s'ils ont changé. */
export function libelleDestinataires(origine: Regle, regle: Regle): string {
  const inchanges =
    origine.permission === regle.permission &&
    memeListe(identifiants(origine.personnes), identifiants(regle.personnes));
  if (inchanges) return origine.destinataires_libelle;
  const permission =
    regle.permissions_disponibles.find((p) => p.valeur === regle.permission)
      ?.libelle ?? regle.permission;
  const { length } = regle.personnes;
  const personnes =
    length > 1 ? `${length} personnes choisies` : '1 personne choisie';
  return (
    [permission, length > 0 && personnes].filter(Boolean).join(', ') ||
    'Personne pour le moment'
  );
}

export const reglesIncompletes = (
  serveur: ReglesNotifications,
  brouillon: BrouillonRegles,
): boolean =>
  toutesLesRegles(serveur.groupes).some(
    (regle) =>
      // Une règle déjà incomplète côté serveur ne bloque pas les autres.
      brouillon.regles[regle.type] !== undefined &&
      manqueRegle(appliquerModification(regle, brouillon)) !== null,
  );
