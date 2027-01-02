import { isValidPhoneNumber } from 'react-phone-number-input';

import { lireMontant, montantASaisir } from '@/utils/montant';
import { normaliserTelephone } from '@/utils/phone';

import type {
  Facture,
  FactureCreate,
  LigneFactureCreate,
  Prestation,
} from '../types/schemas';

export interface LigneSaisie {
  /** `null` : ligne libre. */
  prestation_id: number | null;
  libelle: string;
  prix: string;
  quantite: string;
}

export interface SaisieFacture {
  source: 'rdv' | 'libre';
  rdv: number | null;
  nom: string;
  prenom: string;
  telephone: string;
  lignes: LigneSaisie[];
  notes: string;
}

export const LIGNE_LIBRE: LigneSaisie = {
  prestation_id: null,
  libelle: '',
  prix: '',
  quantite: '1',
};

export const lignePrestation = ({
  id,
  libelle,
  prix,
}: Prestation): LigneSaisie => ({
  prestation_id: id,
  libelle,
  prix: montantASaisir(prix),
  quantite: '1',
});

/**
 * Lignes d'un brouillon déjà commencé. Une prestation qui n'est plus proposée
 * devient une ligne libre : elle garde son libellé et son prix.
 */
export const lignesDuBrouillon = (
  { lignes }: Pick<Facture, 'lignes'>,
  prestations: readonly Prestation[],
): LigneSaisie[] =>
  lignes.map((ligne) => ({
    prestation_id: prestations.some(({ id }) => id === ligne.prestation_id)
      ? ligne.prestation_id
      : null,
    libelle: ligne.description,
    prix: montantASaisir(ligne.prix_unitaire),
    quantite: String(ligne.quantite),
  }));

const lireQuantite = (saisie: string) =>
  /^\d+$/.test(saisie.trim()) ? Number(saisie) : NaN;

const quantiteJuste = ({ quantite }: LigneSaisie) =>
  lireQuantite(quantite) >= 1;
const prixIllisible = ({ prix }: LigneSaisie) =>
  prix.trim() !== '' && Number.isNaN(lireMontant(prix));
const ligneJuste = (ligne: LigneSaisie) =>
  quantiteJuste(ligne) &&
  (ligne.prestation_id !== null ||
    (ligne.libelle.trim() !== '' && lireMontant(ligne.prix) > 0));

/** Total affiché pendant la saisie. Zéro tant qu'une ligne n'est pas juste. */
export const totalSaisi = (lignes: readonly LigneSaisie[]) =>
  lignes.every(ligneJuste)
    ? lignes.reduce(
        (somme, { prix, quantite }) =>
          somme + lireMontant(prix) * lireQuantite(quantite),
        0,
      )
    : 0;

export type ErreursFacture = Partial<
  Record<'patient' | 'telephone' | 'site' | 'lignes', string>
>;

export function erreursFacture(
  saisie: SaisieFacture,
  siteId: number | undefined,
): ErreursFacture {
  const erreurs: ErreursFacture = {};
  if (!siteId) erreurs.site = 'Choisissez le site de la facture.';

  if (saisie.source === 'rdv') {
    if (saisie.rdv === null) {
      erreurs.patient = 'Choisissez le rendez-vous, ou « Sans rendez-vous ».';
    }
  } else {
    if (!saisie.nom.trim() || !saisie.prenom.trim()) {
      erreurs.patient = 'Indiquez le nom et le prénom du patient.';
    }
    const telephone = normaliserTelephone(saisie.telephone);
    if (telephone && !isValidPhoneNumber(telephone)) {
      erreurs.telephone = 'Numéro invalide : 9 chiffres, ex. 77 123 45 67.';
    }
  }

  if (saisie.lignes.length === 0) {
    erreurs.lignes = 'Choisissez au moins une prestation.';
  } else if (!saisie.lignes.every(quantiteJuste)) {
    erreurs.lignes = 'Quantité : un nombre entier, au moins 1.';
  } else if (!saisie.lignes.every(ligneJuste)) {
    erreurs.lignes = saisie.lignes.some(prixIllisible)
      ? 'Ligne libre : écrivez le prix en chiffres, avec une virgule pour les centimes.'
      : 'Ligne libre : indiquez le libellé et un prix supérieur à 0.';
  }
  return erreurs;
}

/**
 * Le prix affiché part avec la ligne : la facture vaut le total que la
 * personne a lu, même si le catalogue change entre-temps.
 */
const corpsLigne = (ligne: LigneSaisie): LigneFactureCreate => ({
  prestation_id: ligne.prestation_id,
  description: ligne.libelle.trim(),
  quantite: lireQuantite(ligne.quantite),
  prix_unitaire: String(lireMontant(ligne.prix)),
});

export const corpsLignes = ({ lignes, notes }: SaisieFacture) => ({
  lignes: lignes.map(corpsLigne),
  notes: notes.trim(),
});

export const corpsFacture = (
  saisie: SaisieFacture,
  siteId: number,
): FactureCreate => ({
  site_id: siteId,
  ...(saisie.source === 'rdv' && saisie.rdv !== null
    ? // L'API reprend le nom et le téléphone du rendez-vous.
      { rendez_vous_id: saisie.rdv }
    : {
        patient_nom: saisie.nom.trim(),
        patient_prenom: saisie.prenom.trim(),
        patient_phone: normaliserTelephone(saisie.telephone),
      }),
  ...corpsLignes(saisie),
});
