import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api-client';

import type {
  Facture,
  FactureCreate,
  FactureUpdate,
  PaiementCreate,
} from '../types/schemas';

import { addPaiement } from './add-paiement';
import { emettreFacture } from './emettre-facture';
import { getFacture } from './get-facture';
import { rafraichirFactures } from './rafraichir-factures';

const createFacture = (data: FactureCreate): Promise<Facture> =>
  api.post('/billing/factures/', data, { silentErrors: true });

const updateFacture = (id: number, data: FactureUpdate): Promise<Facture> =>
  api.patch(`/billing/factures/${id}/`, data, { silentErrors: true });

interface Enregistrement {
  /** Une facture à créer, ou les lignes d'un brouillon qui existe déjà. */
  facture:
    | { creation: FactureCreate }
    | { brouillonId: number; changement: FactureUpdate };
  /** Absent : la facture reste en brouillon. */
  paiement?: PaiementCreate;
}

export interface ResultatEnregistrement {
  facture: Facture;
  /**
   * `interrompu` : la facture est enregistrée, mais pas le paiement. Il ne
   * faut pas la créer une seconde fois : on reprend à l'étape manquante.
   * `a-verifier` : paiement envoyé, sans réponse ni relecture. Il est peut-être
   * passé.
   */
  etape: 'brouillon' | 'encaissee' | 'interrompu' | 'a-verifier';
}

async function enregistrer({
  facture: demande,
  paiement,
}: Enregistrement): Promise<ResultatEnregistrement> {
  const facture =
    'creation' in demande
      ? await createFacture(demande.creation)
      : await updateFacture(demande.brouillonId, demande.changement);
  if (!paiement) return { facture, etape: 'brouillon' };

  let paiementEnvoye = false;
  try {
    await emettreFacture(facture.id);
    paiementEnvoye = true;
    await addPaiement({ factureId: facture.id, data: paiement });
    return { facture, etape: 'encaissee' };
  } catch {
    // La réponse a pu se perdre après l'écriture : on relit avant de conclure.
    const relue = await getFacture(facture.id, { silentErrors: true }).catch(
      () => null,
    );
    if (!relue) {
      return { facture, etape: paiementEnvoye ? 'a-verifier' : 'interrompu' };
    }
    const paye = Number(relue.montant_paye) >= Number(paiement.montant);
    return { facture: relue, etape: paye ? 'encaissee' : 'interrompu' };
  }
}

/**
 * Crée ou complète une facture ; avec un paiement, l'émet puis l'encaisse.
 * L'API n'a pas d'appel unique pour ces trois étapes.
 */
export const useEnregistrerFacture = ({
  mutationConfig,
}: {
  mutationConfig?: { onSuccess?: (resultat: ResultatEnregistrement) => void };
} = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: enregistrer,
    onSuccess: (resultat) => mutationConfig?.onSuccess?.(resultat),
    onSettled: () => void rafraichirFactures(queryClient),
  });
};
