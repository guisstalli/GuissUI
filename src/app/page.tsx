import { redirect } from 'next/navigation';

import { paths } from '@/config/paths';

/**
 * Racine = entrée du personnel. Le middleware l'envoie à l'accueil de son
 * rôle ; cette page n'est qu'un repli, s'il n'a pas pu lire le rôle.
 * Un visiteur non connecté est intercepté par le middleware et arrive sur
 * la page de connexion — l'habitude « taper le domaine → login » est
 * conservée. Le site public est un CMS séparé.
 */
export default function RootPage() {
  redirect(paths.dashboard.getHref());
}
