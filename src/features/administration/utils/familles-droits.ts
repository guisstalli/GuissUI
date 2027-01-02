import { libelleDuDroit } from '@/lib/libelles-droits';

import type { CapabilityRegistryItem } from '../types/schemas';

/** Familles du registre, du métier quotidien vers l'administration. */
const FAMILLES: [cle: string, nom: string][] = [
  ['dossiers', 'Dossiers patients'],
  ['examens', 'Examens'],
  ['activite', 'Activité'],
  ['analytique', 'Analyse'],
  ['facturation', 'Facturation'],
  ['ia', 'Assistant IA'],
  ['configuration', 'Réglages'],
  ['administration', 'Administration'],
];

export type Droit = { code: string; libelle: string };
export type FamilleDroits = { cle: string; nom: string; droits: Droit[] };

/** Range le registre par famille ; une famille inconnue passe à la fin. */
export const rangerParFamille = (
  registre: CapabilityRegistryItem[],
): FamilleDroits[] => {
  const connues = FAMILLES.map(([cle]) => cle);
  const autres = registre
    .map(({ category }) => category)
    .filter((cle) => !connues.includes(cle));
  return [
    ...FAMILLES,
    ...[...new Set(autres)].map((cle): [string, string] => [cle, cle]),
  ]
    .map(([cle, nom]) => ({
      cle,
      nom,
      droits: registre
        .filter(({ category }) => category === cle)
        .map(({ code, label }) => ({
          code,
          libelle: libelleDuDroit(code) ?? label,
        })),
    }))
    .filter(({ droits }) => droits.length > 0);
};

/** Le nom d'un droit, à défaut celui du registre, à défaut son code. */
export const nomDuDroit = (
  code: string,
  registre: CapabilityRegistryItem[],
): string =>
  libelleDuDroit(code) ??
  registre.find((droit) => droit.code === code)?.label ??
  code;

/** « Rien », « 3 sur 12 » ou « Tout ». */
export const resumerFamille = (tenus: number, total: number): string => {
  if (tenus === 0) return 'Rien';
  return tenus === total ? 'Tout' : `${tenus} sur ${total}`;
};
