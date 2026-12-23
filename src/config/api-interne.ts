import { clientEnv } from './env';

/**
 * URL utilisee par CE serveur pour joindre l'API.
 *
 * `clientEnv.API_URL` est publique (`NEXT_PUBLIC_*`) : le navigateur s'en sert
 * aussi, c'est donc l'adresse EXTERNE. Un appel serveur-a-serveur qui l'emprunte
 * ressort par Traefik, qui ajoute un saut a `X-Forwarded-For` — Django lit alors
 * l'adresse de sortie de Next.js et journalisait la passerelle Docker pour
 * CHAQUE connexion.
 *
 * En passant par le reseau interne il n'y a plus de proxy intermediaire : la
 * chaine qu'on envoie arrive intacte. On y gagne aussi un aller-retour reseau.
 *
 * Repli sur l'URL publique si la variable n'est pas posee : le comportement
 * reste alors celui d'avant, degrade mais fonctionnel — jamais une panne
 * d'authentification.
 */
export const API_URL_INTERNE =
  process.env.INTERNAL_API_URL || clientEnv.API_URL;

/**
 * En-tetes obligatoires pour tout appel serveur-a-serveur vers l'API.
 *
 * Django tourne avec `SECURE_SSL_REDIRECT=True` et
 * `SECURE_PROXY_SSL_HEADER=("HTTP_X_FORWARDED_PROTO", "https")`. En clair sur
 * le reseau interne, une requete dont le Host est AUTORISE recoit donc un 301
 * vers `https://<host>:8000/...`. Le client suit la redirection, tente une
 * poignee de main TLS contre Daphne — qui ne parle que HTTP — et attend
 * indefiniment : `UND_ERR_CONNECT_TIMEOUT`.
 *
 * Le piege de diagnostic : par ADRESSE IP, le Host n'est pas dans
 * ALLOWED_HOSTS, Django repond 400 AVANT d'arriver a la redirection. Ce 400
 * ressemble a une preuve que la liaison fonctionne, alors qu'il prouve
 * l'inverse — la requete n'atteint jamais le reste de la pile.
 *
 * Le trafic public ne rencontre pas ce probleme : Traefik termine le TLS et
 * pose lui-meme cet en-tete. Ici, personne ne le pose a notre place.
 */
export function enTetesProxyInterne(): Record<string, string> {
  return { 'X-Forwarded-Proto': 'https' };
}
