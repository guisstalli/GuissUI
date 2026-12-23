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

const page = (chemin: string) => `${clientEnv.SITE_PUBLIC_URL}/fr/${chemin}`;

/** Pages du site public (CMS) vers lesquelles l'application renvoie. */
export const SITE_PUBLIC = {
  accueil: `${clientEnv.SITE_PUBLIC_URL}/fr/`,
  depistage: page('ce-que-nous-faisons'),
  demanderJournee: page('ce-que-nous-faisons/demander-une-journee'),
  journal: page('journal'),
  centre: page('le-centre'),
  contact: page('contact'),
} as const;

export type RubriquePublique = 'journees' | 'rendez-vous';

/** Le même menu que le site public ; deux rubriques vivent dans cette application. */
export const MENU_PUBLIC: readonly {
  libelle: string;
  href: string;
  rubrique?: RubriquePublique;
}[] = [
  { libelle: 'Dépistage', href: SITE_PUBLIC.depistage },
  {
    libelle: 'Journées',
    href: paths.events.publicList.getHref(),
    rubrique: 'journees',
  },
  {
    libelle: 'Rendez-vous',
    href: paths.rdv.publicBooking.getHref(),
    rubrique: 'rendez-vous',
  },
  { libelle: 'Journal', href: SITE_PUBLIC.journal },
  { libelle: 'Le centre', href: SITE_PUBLIC.centre },
  { libelle: 'Contact', href: SITE_PUBLIC.contact },
];
