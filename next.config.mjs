/** @type {import('next').NextConfig} */

// En-têtes de sécurité appliqués à toutes les routes. La CSP limite les
// origines de scripts/connexions : en cas de XSS, elle borne l'exfiltration
// et l'exécution de script injecté. 'unsafe-inline'/'unsafe-eval' sur script
// restent nécessaires au runtime Next 14 (à durcir avec un nonce ultérieurement).
const IS_DEV = process.env.NODE_ENV !== 'production';

// NEXT_PUBLIC_API_URL peut être relative ou absente au build : ne jamais lever.
function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}
const API_ORIGIN = originOf(process.env.NEXT_PUBLIC_API_URL ?? '');
const API_WS_ORIGIN = API_ORIGIN ? API_ORIGIN.replace(/^http/, 'ws') : '';

// En dev, MinIO/API tournent en http://localhost : à autoriser hors production.
const devSources = IS_DEV ? ['http://localhost:*', 'ws://localhost:*'] : [];
const connectSrc = [
  "'self'",
  API_ORIGIN,
  API_WS_ORIGIN,
  'https://s3.guisstalli.com',
  ...devSources,
]
  .filter(Boolean)
  .join(' ');
// Images S3/MinIO présignées : https en prod, http://localhost en dev.
const imgSrc = [
  "'self'",
  'data:',
  'blob:',
  'https:',
  ...(IS_DEV ? ['http:'] : []),
].join(' ');

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${IS_DEV ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src ${imgSrc}`,
  "font-src 'self' data:",
  `connect-src ${connectSrc}`,
  // Aperçus PDF : <iframe>/<object> sur une URL blob: (facture, dossier partagé).
  "frame-src 'self' blob:",
  "object-src 'self' blob:",
  "media-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    // microphone=(self) : la dictée vocale (use-dictation) appelle getUserMedia.
    value: 'camera=(), microphone=(self), geolocation=()',
  },
];

const SITE_PUBLIC = (process.env.NEXT_PUBLIC_SITE_PUBLIC_URL ?? '').replace(
  /\/+$/,
  '',
);

const nextConfig = {
  // Les liens deja envoyes (WhatsApp/email : annulation, replanification,
  // inscriptions) pointent vers les anciens chemins publics — redirections
  // permanentes vers le nouveau prefixe /public.
  async redirects() {
    return [
      {
        // Ancienne page d'accueil publique, dont l'adresse a été donnée à Meta.
        source: '/landing',
        destination: SITE_PUBLIC ? `${SITE_PUBLIC}/` : '/public/rendez-vous',
        permanent: false,
      },
      {
        // Les rappels se règlent désormais avec les autres notifications.
        source: '/parametres',
        has: [{ type: 'query', key: 'tab', value: 'rappels' }],
        destination: '/parametres/notifications',
        permanent: false,
      },
      // Les conducteurs vivent dans Patients, et chaque liste d'examens est un
      // filtre de la liste unique.
      ...[
        ['/conducteurs', '/patients?type=conducteur'],
        ['/conducteurs/corbeille', '/patients/corbeille'],
        ['/conducteurs/analytics', '/analytics?onglet=conducteurs'],
        ['/conducteurs/examens', '/exams?type=conducteur'],
        ['/exams/adult', '/exams?type=adulte'],
        ['/exams/child', '/exams?type=enfant'],
        ['/exams/incomplete', '/exams?etat=cours'],
        ['/facturation/:id(\\d+)', '/facturation'],
      ].map(([source, destination]) => ({
        source,
        destination,
        permanent: false,
      })),
      {
        source: '/rendez-vous/:path*',
        destination: '/public/rendez-vous/:path*',
        permanent: true,
      },
      {
        source: '/rendez-vous',
        destination: '/public/rendez-vous',
        permanent: true,
      },
      {
        source: '/evenements/:path*',
        destination: '/public/evenements/:path*',
        permanent: true,
      },
      {
        source: '/evenements',
        destination: '/public/evenements',
        permanent: true,
      },
      {
        // QR codes deja imprimes (ancienne URL backend erronee)
        source: '/events/public/:slug',
        destination: '/public/evenements/:slug',
        permanent: true,
      },
    ];
  },
  reactStrictMode: true,
  output: 'standalone',
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
