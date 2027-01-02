import { type Role, ROLES } from '@/lib/authorization';

/** Pastille des initiales et du rôle : une couleur par rôle, lisible en clair et en sombre. */
const PASTILLES: Record<Role, string> = {
  ADMIN: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  STAFF: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  DOCTEUR: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
  TECHNICIEN:
    'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  DATA_ENTRY:
    'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
  SUPERUSER:
    'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300',
};

export const pastilleDuRole = (role: string | undefined): string =>
  role && role in ROLES
    ? PASTILLES[role as Role]
    : 'bg-muted text-muted-foreground';

/** Deux lettres : prénom et nom, sinon le début de l'adresse. */
export const initiales = (nom: string, email: string): string => {
  const mots = nom.trim().split(/\s+/).filter(Boolean);
  const lettres = mots.length
    ? mots.map((mot) => mot[0]).join('')
    : email.slice(0, 2);
  return lettres.slice(0, 2).toUpperCase();
};
