import { NextResponse, type NextRequest } from 'next/server';
import { withAuth } from 'next-auth/middleware';

import { clientEnv } from '@/config/env';
import {
  INTERNAL_APP_ROLES,
  ROLES,
  isAdminAreaPath,
  isPathBlockedForRole,
} from '@/lib/authorization';
import { accueilDomaineRacine } from '@/lib/domaine-racine';

const withAuthMiddleware = withAuth(
  function middleware(req) {
    const token = req.nextauth.token;

    if (!token) {
      return NextResponse.next();
    }

    const userRole = token.role as string | undefined;
    const hasInternalRole =
      userRole !== undefined &&
      INTERNAL_APP_ROLES.includes(
        userRole as (typeof ROLES)[keyof typeof ROLES],
      );

    if (hasInternalRole) {
      // P27 / P27 ter : certaines pages sont fermées à l'agent de saisie.
      if (isPathBlockedForRole(userRole, req.nextUrl.pathname)) {
        return NextResponse.redirect(new URL('/unauthorized', req.url));
      }
      return NextResponse.next();
    }

    // ADMIN : rôle technique, exclu des écrans cliniques mais légitime dans
    // l'espace d'administration. Hors de cet espace on le renvoie vers SON
    // tableau de bord, pas vers /unauthorized : le compte est valide, seule la
    // destination ne l'est pas — et /unauthorized affirmait à tort « votre
    // compte n'a pas le rôle Administrateur ».
    if (userRole === ROLES.ADMIN) {
      return isAdminAreaPath(req.nextUrl.pathname)
        ? NextResponse.next()
        : NextResponse.redirect(new URL('/administration', req.url));
    }

    return NextResponse.redirect(new URL('/unauthorized', req.url));
  },
  {
    pages: {
      signIn: '/auth/login',
    },
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  },
);

export default function middleware(req: NextRequest) {
  // Le domaine racine passe AVANT l'authentification : sans cela, un visiteur
  // de guisstalli.com arriverait sur la connexion du personnel. Le renvoi est
  // temporaire (307) pour que le navigateur ne le retienne pas.
  if (req.nextUrl.pathname === '/') {
    const accueil = accueilDomaineRacine(
      req.headers.get('host'),
      clientEnv.SITE_PUBLIC_URL,
      clientEnv.APP_URL,
    );
    if (accueil) return NextResponse.redirect(accueil);
  }

  return (
    withAuthMiddleware as unknown as (
      r: NextRequest,
    ) => ReturnType<typeof NextResponse.next>
  )(req);
}

export const config = {
  matcher: [
    '/((?!api/auth|auth|unauthorized|public|evenements|rendez-vous|dossier|_next/static|_next/image|favicon.ico|.*\\..*).*)',
  ],
};
