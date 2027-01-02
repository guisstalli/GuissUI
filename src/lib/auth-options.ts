import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

import { API_URL_INTERNE, enTetesProxyInterne } from '@/config/api-interne';
import {
  KEYCLOAK,
  keycloakActif,
  motDePasseActif,
} from '@/config/keycloak-serveur';
import { REGLAGES_SESSION } from '@/config/session-serveur';
import { avecDelai } from '@/lib/delai';
import { SERVICE_INDISPONIBLE, codeLimite } from '@/lib/erreurs-connexion';
import { fermerSession, fournisseurKeycloak } from '@/lib/keycloak';
import {
  decodeJwtExpMs,
  doitRenouveler,
  renouvelerJeton,
} from '@/lib/session-refresh';
import { secondesAvantReprise } from '@/utils/limite-debit';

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
 * Prénom et nom, que la réponse de connexion ne porte pas. Un échec ne bloque
 * pas la connexion : l'adresse e-mail sert alors de nom.
 */
async function lireNom(accessToken: string): Promise<string> {
  const moi = await avecDelai(REGLAGES_SESSION.DELAI_MS, async (signal) => {
    const response = await fetch(`${API_URL_INTERNE}/users/me/`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...enTetesProxyInterne(),
      },
      signal,
    });
    return response.ok ? await response.json() : null;
  }).catch(() => null);
  return [moi?.profile?.first_name, moi?.profile?.last_name]
    .filter(Boolean)
    .join(' ');
}

const fournisseurMotDePasse = () =>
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

      const requete: RequestInit = {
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
      };

      const { status, attente, data } = await avecDelai(
        REGLAGES_SESSION.DELAI_MS,
        async (signal) => {
          const response = await fetch(`${API_URL_INTERNE}/auth/jwt/login/`, {
            ...requete,
            signal,
          });
          return {
            status: response.status,
            attente: response.headers.get('Retry-After'),
            data: response.ok ? await response.json() : null,
          };
        },
      ).catch(() => {
        throw new Error(SERVICE_INDISPONIBLE);
      });

      // `return null` s'affiche « Identifiants incorrects » : trompeur quand
      // l'API limite les tentatives ou ne repond pas.
      if (status === 429) {
        throw new Error(codeLimite(secondesAvantReprise(attente)));
      }
      if (status >= 500) throw new Error(SERVICE_INDISPONIBLE);
      if (!data) return null;

      return {
        id: String(data.user.id),
        email: data.user.email,
        name: (await lireNom(data.access)) || data.user.email,
        role: data.user.role,
        accessToken: data.access,
        refreshToken: data.refresh,
      };
    },
  });

export const authOptions: NextAuthOptions = {
  debug: process.env.NODE_ENV === 'development',

  providers: [
    ...(keycloakActif ? [fournisseurKeycloak()] : []),
    ...(motDePasseActif ? [fournisseurMotDePasse()] : []),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60,
  },

  events: {
    async signOut({ token }) {
      if (token?.source === 'keycloak' && token.refreshToken) {
        await fermerSession(token.refreshToken);
      }
    },
  },

  callbacks: {
    async signIn({ user, account }) {
      if (!user.refus) return true;
      // Sinon la personne ne pourrait pas essayer avec un autre compte.
      if (account?.refresh_token) await fermerSession(account.refresh_token);
      return `/auth/login?error=${user.refus}`;
    },

    async jwt({ token, user, account }) {
      if (user && account?.provider === 'keycloak') {
        // Reconstruit : ni photo ni autre champ du jeton d'identité dans le cookie.
        return {
          sub: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          source: 'keycloak' as const,
          accessToken: account.access_token,
          refreshToken: account.refresh_token,
          expiresAt: decodeJwtExpMs(account.access_token),
        };
      }

      if (user) {
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.role = user.role;
        token.expiresAt = decodeJwtExpMs(user.accessToken);
        return token;
      }

      return doitRenouveler(token) ? renouvelerJeton(token) : token;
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
      if (token.source === 'keycloak') session.compteUrl = KEYCLOAK.COMPTE_URL;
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
