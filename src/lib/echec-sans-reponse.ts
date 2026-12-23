import { useNotifications } from '@/components/ui/notifications';

/**
 * Annonce qu'une création n'a pas reçu de réponse (réseau coupé).
 *
 * Un refus de l'API est déjà affiché, avec sa cause, par `api-client` : le
 * doubler d'un « Impossible de créer » masquait par exemple la limite atteinte.
 * Une coupure, elle, ne disait rien.
 */
export function annoncerEchecSansReponse(erreur: unknown): void {
  if (!(erreur instanceof TypeError)) return;
  useNotifications.getState().addNotification({
    type: 'error',
    title: 'Pas de réponse du serveur',
    message:
      'Vérifiez la connexion, puis renvoyez le formulaire sans le modifier.',
  });
}
