import { formatPhoneNumberIntl } from 'react-phone-number-input';

/** Numéro lisible à voix haute ; tel quel si le format n'est pas reconnu. */
export const afficherTelephone = (telephone: string): string =>
  formatPhoneNumberIntl(telephone) || telephone;

/** Lien d'appel : chiffres et « + » seulement. */
export const lienTelephone = (telephone: string): string =>
  `tel:${telephone.replace(/[^\d+]/g, '')}`;
