import { format, formatDistanceToNow, isValid } from 'date-fns';
import { fr } from 'date-fns/locale';

/** « il y a 2 heures » ; vide si la date est illisible. */
export const ilYA = (date: string): string => {
  const valeur = new Date(date);
  return isValid(valeur)
    ? formatDistanceToNow(valeur, { addSuffix: true, locale: fr })
    : '';
};

/** « 23 déc., 09:12 » ; vide si la date est illisible. */
export const jourEtHeure = (date: string): string => {
  const valeur = new Date(date);
  return isValid(valeur) ? format(valeur, 'd MMM, HH:mm', { locale: fr }) : '';
};
