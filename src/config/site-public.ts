import { clientEnv } from './env';
import { paths } from './paths';

/** Coordonnées du centre affichées sur les pages publiques. */
export const CENTRE_PUBLIC = {
  nom: 'Centre de Vision Madoune Robert Ndiaye',
  lieu: 'UFR Santé de Thiès',
  adresse: 'UFR Santé, Université Iba Der Thiam de Thiès',
  telephone: '+221 78 175 30 30',
  telephoneHref: 'tel:+221781753030',
  email: 'cvmrn@univ-thies.sn',
} as const;

const page = (chemin: string): string | undefined =>
  clientEnv.SITE_PUBLIC_URL
    ? `${clientEnv.SITE_PUBLIC_URL}/fr/${chemin}`
    : undefined;

/** Pages du site public (CMS) ; absentes quand son adresse n'est pas réglée. */
export const SITE_PUBLIC = {
  accueil: page(''),
  depistage: page('ce-que-nous-faisons'),
  journees: page('journees'),
  journal: page('journal'),
  centre: page('le-centre'),
  contact: page('contact'),
} as const;

/** La liste des journées ; sans site public, une page de repli de l'application. */
export const LIEN_JOURNEES =
  SITE_PUBLIC.journees ?? paths.events.publicList.getHref();

/** Où mène la marque dans l'en-tête public. */
export const ACCUEIL_PUBLIC =
  SITE_PUBLIC.accueil ?? paths.rdv.publicBooking.getHref();

export type RubriquePublique = 'journees' | 'rendez-vous';

interface EntreeMenu {
  libelle: string;
  href: string;
  rubrique?: RubriquePublique;
}

const ENTREES: readonly (Omit<EntreeMenu, 'href'> & { href?: string })[] = [
  { libelle: 'Dépistage', href: SITE_PUBLIC.depistage },
  { libelle: 'Journées', href: LIEN_JOURNEES, rubrique: 'journees' },
  {
    libelle: 'Rendez-vous',
    href: paths.rdv.publicBooking.getHref(),
    rubrique: 'rendez-vous',
  },
  { libelle: 'Journal', href: SITE_PUBLIC.journal },
  { libelle: 'Le centre', href: SITE_PUBLIC.centre },
  { libelle: 'Contact', href: SITE_PUBLIC.contact },
];

/** Le même menu que le site public ; les rendez-vous vivent dans cette application. */
export const MENU_PUBLIC = ENTREES.filter((entree): entree is EntreeMenu =>
  Boolean(entree.href),
);
