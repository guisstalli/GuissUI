import { paths } from '@/config/paths';

/** Domaines encore routés vers cette application, qui reviennent au site public. */
const DOMAINES_RACINE = new Set(['guisstalli.com', 'www.guisstalli.com']);

/**
 * Où envoyer le visiteur qui ouvre `/` sur le domaine racine : jamais vers la
 * connexion du personnel. `null` sur tout autre hôte.
 *
 * Si le site public EST le domaine demandé, y renvoyer bouclerait : la prise de
 * rendez-vous prend alors le relais.
 */
export function accueilDomaineRacine(
  hote: string | null,
  sitePublic: string | undefined,
  application: string,
): string | null {
  const nom = hote?.split(':')[0]?.toLowerCase() ?? '';
  if (!DOMAINES_RACINE.has(nom)) return null;
  if (sitePublic && new URL(sitePublic).hostname !== nom)
    return `${sitePublic}/`;
  return new URL(paths.rdv.publicBooking.getHref(), application).toString();
}
