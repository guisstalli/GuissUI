import { NextAuthOptions } from 'next-auth';
import { JWT } from 'next-auth/jwt';
import CredentialsProvider from 'next-auth/providers/credentials';

import { clientEnv } from '@/config/env';

const API_URL = clientEnv.API_URL;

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
const API_URL_INTERNE = process.env.INTERNAL_API_URL || API_URL;

/**
 * Nombre de proxys de confiance devant CE serveur (append-mode), qui
 * ajoutent chacun une entree a X-Forwarded-For avant que la requete
 * n'atteigne Next.js. Meme variable et meme valeur que cote Django
 * (`TRUSTED_PROXY_COUNT`, cf. `apps/core/request_ip.py`) : Cloudflare (edge,
 * pose la vraie IP visiteur) + Traefik (append son propre saut) = 2.
 *
 * PIEGE VECU (bascule prod 2026-08-16) : quand seul Traefik etait devant
 * Next.js, prendre la DERNIERE entree suffisait. L'ajout du proxy Cloudflare
 * (bascule DNS app.guisstalli.com) a introduit un saut supplementaire sans
 * que cette valeur soit mise a jour ici -> la derniere entree devenait l'IP
 * de sortie de Cloudflare, pas celle du visiteur, et TOUTE connexion se
 * retrouvait journalisee sous la meme IP Cloudflare cote Django.
 */
const TRUSTED_PROXY_COUNT = Number(process.env.TRUSTED_PROXY_COUNT ?? '1');

/**
 * IP reelle du client, extraite des en-tetes recus par CE serveur.
 *
 * Meme regle que `apps/core/request_ip.py` cote serveur : avec des proxys qui
 * *ajoutent* a la chaine, la seule entree non falsifiable est celle posee par
 * le proxy de confiance le PLUS EXTERNE, soit `adresses[length - N]` pour N
 * proxys de confiance. Prendre l'entree la plus a gauche laisserait un client
 * envoyer `X-Forwarded-For: 6.6.6.6` et signer ses connexions sous une fausse
 * adresse dans le journal de securite.
 */
function clientIpDepuisEnTetes(
  headers: Record<string, string> | undefined,
): string | null {
  if (!headers) return null;

  const xff = headers['x-forwarded-for'] ?? headers['X-Forwarded-For'];
  if (xff) {
    const adresses = xff
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (adresses.length > 0) {
      const index = Math.max(
        0,
        adresses.length - Math.max(1, TRUSTED_PROXY_COUNT),
      );
      return adresses[index];
    }
  }

  return headers['x-real-ip'] ?? null;
}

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
function enTetesProxyInterne(): Record<string, string> {
  return { 'X-Forwarded-Proto': 'https' };
}

function decodeJwtExpMs(accessToken: string | undefined): number {
  if (!accessToken) return Date.now() + 60 * 60 * 1000;
  try {
    const parts = accessToken.split('.');
    if (parts.length < 2) return Date.now() + 60 * 60 * 1000;
    const payload = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf8'),
    );
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000;
    }
  } catch {
    // repli 60 min
  }
  return Date.now() + 60 * 60 * 1000;
}

const inFlightRefreshes = new Map<string, Promise<JWT>>();

async function refreshAccessToken(token: JWT): Promise<JWT> {
  const key = token.refreshToken ?? '';
  const existing = key ? inFlightRefreshes.get(key) : undefined;
  if (existing) return existing;

  const task = (async (): Promise<JWT> => {
    try {
      // Egalement serveur-a-serveur : meme raison de passer par le reseau interne.
      const response = await fetch(`${API_URL_INTERNE}/auth/jwt/refresh/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...enTetesProxyInterne(),
        },
        body: JSON.stringify({ refresh: token.refreshToken }),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status}: ${text.slice(0, 200)}`);
      }

      const data = await response.json();

      return {
        ...token,
        accessToken: data.access,
        // Refresh token rotation: use new refresh if provided, keep old otherwise
        refreshToken: data.refresh ?? token.refreshToken,
        expiresAt: decodeJwtExpMs(data.access),
        error: undefined,
      };
    } catch (error) {
      console.error('[auth] Token refresh failed:', error);
      return {
        ...token,
        error: 'RefreshAccessTokenError',
      };
    } finally {
      if (key) inFlightRefreshes.delete(key);
    }
  })();

  if (key) inFlightRefreshes.set(key, task);
  return task;
}

export const authOptions: NextAuthOptions = {
  debug: process.env.NODE_ENV === 'development',

  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Mot de passe', type: 'password' },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const ipClient = clientIpDepuisEnTetes(req?.headers);

        const response = await fetch(`${API_URL_INTERNE}/auth/jwt/login/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...enTetesProxyInterne(),
            // La requete part de CE serveur, pas du navigateur : sans cet
            // en-tete le journal de securite enregistrait la passerelle Docker
            // pour toute connexion, alors que les consultations d'examen —
            // qui vont du navigateur droit a l'API — portaient la vraie IP.
            // Deux origines incoherentes dans le meme journal.
            ...(ipClient ? { 'X-Forwarded-For': ipClient } : {}),
          },
          body: JSON.stringify({
            email: credentials.email,
            password: credentials.password,
          }),
        });

        if (!response.ok) {
          return null;
        }

        const data = await response.json();

        return {
          id: String(data.user.id),
          email: data.user.email,
          name:
            `${data.user.profile?.first_name ?? ''} ${data.user.profile?.last_name ?? ''}`.trim() ||
            data.user.email,
          role: data.user.role,
          accessToken: data.access,
          refreshToken: data.refresh,
        };
      },
    }),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60,
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.role = user.role;
        token.expiresAt = Date.now() + 60 * 60 * 1000;
        return token;
      }

      if (Date.now() < (token.expiresAt as number) - 10_000) {
        return token;
      }

      return refreshAccessToken(token);
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as string;
      }
      session.accessToken = token.accessToken as string;
      // Le refresh token reste dans le JWT httpOnly : ne jamais l'exposer
      // à la session lisible côté client (surface XSS).
      session.error = token.error as string | undefined;
      return session;
    },

    async redirect({ url, baseUrl }) {
      // Comparaison stricte d'origine : `startsWith` laisserait passer
      // https://app.example.com.evil.com (open redirect).
      try {
        const target = new URL(url, baseUrl);
        return target.origin === new URL(baseUrl).origin
          ? target.toString()
          : baseUrl;
      } catch {
        return baseUrl;
      }
    },
  },

  pages: {
    signIn: '/auth/login',
  },
};
