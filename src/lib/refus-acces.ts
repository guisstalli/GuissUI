import { useNotifications } from '@/components/ui/notifications';

/**
 * Un refus (403) peut venir de droits retirés pendant la session. Le client
 * HTTP ne connaît pas le cache des droits : celui qui le tient s'inscrit ici
 * pour les relire, et répond `true` s'ils ont changé.
 */
type Relecture = () => Promise<boolean>;

let relire: Relecture | null = null;
let enCours: { relecture: Promise<boolean>; annonce: boolean } | null = null;

export function surRefusDAcces(relecture: Relecture): () => void {
  relire = relecture;
  return () => {
    if (relire === relecture) relire = null;
  };
}

const annoncer = (droitsChanges: boolean) => {
  useNotifications.getState().addNotification({
    type: 'error',
    title: droitsChanges ? 'Action refusée' : 'Accès refusé',
    message: droitsChanges
      ? 'Vos droits ont changé. La page est à jour.'
      : "Vous n'avez pas les permissions nécessaires pour cette action.",
  });
};

/**
 * Relit les droits après un refus, puis l'annonce. Une page lance plusieurs
 * appels : une seule relecture et une seule annonce suffisent.
 */
export async function traiterRefusDAcces({
  silencieux,
}: {
  /** L'appelant affiche lui-même le message du serveur. */
  silencieux: boolean;
}): Promise<void> {
  enCours ??= {
    relecture: (relire?.() ?? Promise.resolve(false)).catch(() => false),
    annonce: false,
  };
  const refus = enCours;
  const droitsChanges = await refus.relecture;
  if (enCours === refus) enCours = null;
  if (silencieux || refus.annonce) return;
  refus.annonce = true;
  annoncer(droitsChanges);
}
