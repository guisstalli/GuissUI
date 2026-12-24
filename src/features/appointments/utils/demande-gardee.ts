import type { z } from 'zod';

import { RendezVousConfirmationSchema } from '../types/schemas';

/**
 * La demande envoyée, gardée le temps de l'onglet pour survivre à un
 * rechargement. Jamais le nom, le téléphone ni le motif : le téléphone ou
 * l'ordinateur peut servir à plusieurs personnes.
 */
const CLE = 'guiss.demande-rdv';

const DemandeGardeeSchema = RendezVousConfirmationSchema.omit({ statut: true });

export type DemandeGardee = z.infer<typeof DemandeGardeeSchema>;

function stockage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null; // stockage interdit par le navigateur
  }
}

/** Le Sénégal vit à l'heure UTC toute l'année. */
const estPassee = ({ date, heure_debut }: DemandeGardee) =>
  new Date(`${date}T${heure_debut.slice(0, 5)}:00Z`).getTime() <= Date.now();

export function garderDemande(demande: DemandeGardee): void {
  try {
    // `parse` retire tout ce que le schéma ne nomme pas.
    const valeur = JSON.stringify(DemandeGardeeSchema.parse(demande));
    stockage()?.setItem(CLE, valeur);
  } catch {
    // Stockage plein ou interdit : la demande est envoyée, c'est l'essentiel.
  }
}

/** Oublie la demande ; avec un jeton, seulement si c'est bien celle-là. */
export function oublierDemande(jeton?: string): void {
  if (jeton && lireDemande()?.token_annulation !== jeton) return;
  stockage()?.removeItem(CLE);
}

/** La demande gardée, ou `null`. Passée ou illisible, elle est effacée. */
export function lireDemande(): DemandeGardee | null {
  try {
    const lue = DemandeGardeeSchema.safeParse(
      JSON.parse(stockage()?.getItem(CLE) ?? 'null'),
    );
    if (lue.success && !estPassee(lue.data)) return lue.data;
  } catch {
    // Contenu abîmé : effacé ci-dessous.
  }
  stockage()?.removeItem(CLE);
  return null;
}
