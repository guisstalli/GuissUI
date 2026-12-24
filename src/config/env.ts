import * as z from 'zod';

import { DOMAINES_VITRINE } from '@/lib/vitrine';

/**
 * Client-side environment variables (available in browser)
 * Must be prefixed with NEXT_PUBLIC_
 */
const clientEnvSchema = z.object({
  API_URL: z.string(),
  APP_URL: z.string().optional().default('http://localhost:3000'),
  /** Adresse du site public (CMS), sans barre finale. Vide : premier domaine vitrine. */
  SITE_PUBLIC_URL: z.preprocess(
    (valeur) => (valeur === '' ? undefined : valeur),
    z
      .string()
      .url()
      .default(`https://${Array.from(DOMAINES_VITRINE)[0]}`)
      .transform((adresse) => adresse.replace(/\/+$/, '')),
  ),
  /** Durée de vie d'un brouillon de saisie d'examen, en minutes ; 0 le désactive. */
  BROUILLON_EXAMEN_DUREE_MINUTES: z.preprocess(
    // Un ARG Docker non renseigné arrive vide : c'est « non réglé », pas 0.
    (valeur) => (valeur === '' ? undefined : valeur),
    z.coerce.number().min(0).default(240),
  ),
});

/**
 * Server-side environment variables (only available on server)
 * These should NOT be accessed from client components
 */
const serverEnvSchema = z.object({
  NEXTAUTH_URL: z.string(),
  NEXTAUTH_SECRET: z.string(),
});

const createClientEnv = () => {
  const envVars = {
    API_URL: process.env.NEXT_PUBLIC_API_URL,
    APP_URL: process.env.NEXT_PUBLIC_URL,
    SITE_PUBLIC_URL: process.env.NEXT_PUBLIC_SITE_PUBLIC_URL,
    BROUILLON_EXAMEN_DUREE_MINUTES:
      process.env.NEXT_PUBLIC_BROUILLON_EXAMEN_DUREE_MINUTES,
  };

  const parsedEnv = clientEnvSchema.safeParse(envVars);

  if (!parsedEnv.success) {
    throw new Error(
      `Invalid client env provided.
The following variables are missing or invalid:
${Object.entries(parsedEnv.error.flatten().fieldErrors)
  .map(([k, v]) => `- ${k}: ${v}`)
  .join('\n')}
`,
    );
  }

  return parsedEnv.data;
};

const createServerEnv = () => {
  // Skip validation on client-side - these vars are not available in browser
  if (typeof window !== 'undefined') {
    return {
      NEXTAUTH_URL: '',
      NEXTAUTH_SECRET: '',
    };
  }

  const envVars = {
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
  };

  const parsedEnv = serverEnvSchema.safeParse(envVars);

  if (!parsedEnv.success) {
    throw new Error(
      `Invalid server env provided.
The following variables are missing or invalid:
${Object.entries(parsedEnv.error.flatten().fieldErrors)
  .map(([k, v]) => `- ${k}: ${v}`)
  .join('\n')}
`,
    );
  }

  return parsedEnv.data;
};

// Client env - safe to use anywhere (browser + server)
export const clientEnv = createClientEnv();

// Server env - only use in server components, API routes, middleware
export const serverEnv = createServerEnv();

// Combined env for backward compatibility
export const env = {
  ...clientEnv,
  ...serverEnv,
};
