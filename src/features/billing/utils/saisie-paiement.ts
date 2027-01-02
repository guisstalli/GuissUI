import { aujourdhui } from '@/utils/dates-fr';
import { ecrireMontant, lireMontant } from '@/utils/montant';

import type { PaiementCreate, PaiementMode } from '../types/schemas';

export interface SaisiePaiement {
  /** `null` : pas touché, le champ suit le montant dû. */
  montant: string | null;
  mode: PaiementMode;
  date: string;
  reference: string;
}

export const paiementVide = (): SaisiePaiement => ({
  montant: null,
  mode: 'especes',
  date: aujourdhui(),
  reference: '',
});

export const montantPaye = ({ montant }: SaisiePaiement, du: number) =>
  montant === null ? du : lireMontant(montant);

export type ErreursPaiement = Partial<Record<'montant' | 'date', string>>;

export function erreursPaiement(
  saisie: SaisiePaiement,
  du: number,
): ErreursPaiement {
  const montant = montantPaye(saisie, du);
  const illisible = Number.isNaN(montant) && saisie.montant?.trim();
  return {
    ...(!(montant > 0) && {
      montant: illisible
        ? 'Écrivez le montant en chiffres, avec une virgule pour les centimes.'
        : 'Indiquez un montant supérieur à 0.',
    }),
    ...(!saisie.date && { date: 'Indiquez la date.' }),
  };
}

/** Un paiement partiel ou trop élevé se signale, sans bloquer l'encaissement. */
export function avisPaiement(saisie: SaisiePaiement, du: number) {
  const montant = montantPaye(saisie, du);
  if (!(montant > 0) || montant === du) return undefined;
  return montant < du
    ? `Paiement partiel : la facture reste « À payer », reste ${ecrireMontant(du - montant)}.`
    : `Dépasse le montant dû de ${ecrireMontant(montant - du)}.`;
}

export const corpsPaiement = (
  saisie: SaisiePaiement,
  du: number,
): PaiementCreate => ({
  montant: String(montantPaye(saisie, du)),
  mode: saisie.mode,
  date_paiement: saisie.date,
  reference: saisie.reference.trim(),
});

/** « Encaissé : 5 000 F CFA · reste 20 000 F CFA ». */
export function messageEncaisse(montant: number, du: number): string {
  const reste = du - montant;
  return `Encaissé : ${ecrireMontant(montant)}${
    reste > 0 ? ` · reste ${ecrireMontant(reste)}` : ''
  }`;
}
