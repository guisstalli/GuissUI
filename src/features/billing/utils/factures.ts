import type { Facture, PaiementMode } from '../types/schemas';

export const ETATS_FACTURE = {
  brouillon: { libelle: 'Brouillon', variante: 'neutre' },
  emise: { libelle: 'À payer', variante: 'alerte' },
  payee: { libelle: 'Payée', variante: 'succes' },
  annulee: { libelle: 'Annulée', variante: 'danger' },
} as const;

export const MODES_PAIEMENT: Record<PaiementMode, string> = {
  especes: 'Espèces',
  wave: 'Wave',
  orange_money: 'Orange Money',
  virement: 'Virement bancaire',
};

export const nomFacture = ({
  patient_prenom,
  patient_nom,
}: Pick<Facture, 'patient_prenom' | 'patient_nom'>) =>
  `${patient_prenom} ${patient_nom}`.trim();

/** « 2 × Consultation, Réfraction ». */
export const prestationsDe = ({ lignes }: Pick<Facture, 'lignes'>) =>
  lignes
    .map(({ quantite, description }) =>
      quantite > 1 ? `${quantite} × ${description}` : description,
    )
    .join(', ');
