import { type Role, ROLES } from '@/lib/authorization';

/**
 * Miroir de `apps/users/hierarchie.py` : chacun administre les comptes d'un
 * rang inférieur au sien. Sert à ne pas proposer un geste que l'API refuse ;
 * c'est elle qui décide.
 */
const rang = (role: string | undefined): number => {
  if (role === ROLES.SUPERUSER) return 2;
  return role === ROLES.ADMIN ? 1 : 0;
};

export const administre = (
  acteur: string | undefined,
  cible: string,
): boolean => rang(acteur) > rang(cible);

/** Rôles que l'API laisse créer à ce rôle. */
export const rolesCreables = (acteur: string | undefined): Role[] => {
  if (acteur === ROLES.SUPERUSER) {
    return [
      ROLES.DOCTEUR,
      ROLES.DATA_ENTRY,
      ROLES.STAFF,
      ROLES.TECHNICIEN,
      ROLES.ADMIN,
    ];
  }
  return acteur === ROLES.ADMIN ? [ROLES.STAFF, ROLES.TECHNICIEN] : [];
};

type CompteNomme = {
  email: string;
  user_profile?: { first_name?: string; last_name?: string } | null;
};

/** L'API garde un compte supprimé, vidé de son nom et de son adresse. */
export const estCompteSupprime = ({ email }: { email: string }): boolean =>
  email.endsWith('@deleted.invalid');

/** Prénom et nom, sinon l'adresse. */
export const nomDuCompte = (compte: CompteNomme): string => {
  if (estCompteSupprime(compte)) return 'Compte supprimé';
  const { first_name, last_name } = compte.user_profile ?? {};
  return [first_name, last_name].filter(Boolean).join(' ') || compte.email;
};

/** Pour chercher sans tenir compte des accents ni des majuscules. */
export const pourRecherche = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
