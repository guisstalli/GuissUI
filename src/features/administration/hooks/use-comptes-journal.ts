import { useUser } from '@/lib/auth';
import { hasPermission } from '@/lib/authorization';

import { useComptes } from '../api/get-comptes';
import type { Compte } from '../types/schemas';

const SANS_COMPTE: Compte[] = [];

/**
 * Les comptes où un journal cherche une personne. `manque` dit pourquoi ils ne
 * sont pas là : sans eux, l'écran ne peut pas conclure qu'une personne n'a
 * aucune ligne.
 */
export function useComptesJournal() {
  const { user } = useUser();
  const lisible = hasPermission(user, 'users:view');
  const { data, isError, refetch } = useComptes({ actif: lisible });
  const pourquoi = !lisible ? 'interdit' : isError ? 'echec' : 'attente';

  return {
    comptes: data?.results ?? SANS_COMPTE,
    manque: data ? undefined : (pourquoi as typeof pourquoi | undefined),
    relire: () => void refetch(),
  };
}

export type ComptesJournal = ReturnType<typeof useComptesJournal>;
