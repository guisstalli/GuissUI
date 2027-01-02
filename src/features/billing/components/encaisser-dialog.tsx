'use client';

import { useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { useNotifications } from '@/components/ui/notifications';
import { ecrireMontant } from '@/utils/montant';

import { useAddPaiement } from '../api/add-paiement';
import { useFacture } from '../api/get-facture';
import type { Facture } from '../types/schemas';
import { nomFacture } from '../utils/factures';
import {
  corpsPaiement,
  type ErreursPaiement,
  erreursPaiement,
  messageEncaisse,
  montantPaye,
  paiementVide,
  type SaisiePaiement,
} from '../utils/saisie-paiement';

import { ChampsPaiement } from './champs-paiement';

interface EncaisserDialogProps {
  facture: Facture;
  /** Ouverte après un enchaînement interrompu : dit où on en est. */
  avis?: string;
  onFermer: () => void;
}

export function EncaisserDialog({
  facture: recue,
  avis,
  onFermer,
}: EncaisserDialogProps) {
  // Relue à l'ouverture : une autre personne a pu encaisser entre-temps.
  const { data: facture = recue } = useFacture(recue.id);
  const [saisie, setSaisie] = useState<SaisiePaiement>(paiementVide);
  const [erreurs, setErreurs] = useState<ErreursPaiement>({});
  const { addNotification } = useNotifications();

  const du = Number(facture.reste_a_payer);
  const dejaPaye = Number(facture.montant_paye);
  const encaissable = facture.statut === 'emise';
  const payer = useAddPaiement({
    mutationConfig: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: messageEncaisse(montantPaye(saisie, du), du),
        });
        onFermer();
      },
    },
  });

  const encaisser = () => {
    const trouvees = erreursPaiement(saisie, du);
    setErreurs(trouvees);
    if (Object.keys(trouvees).length > 0) return;
    payer.mutate({ factureId: facture.id, data: corpsPaiement(saisie, du) });
  };

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Encaisser {facture.numero}</DialogTitle>
          <DialogDescription>
            {[
              nomFacture(facture),
              `total ${ecrireMontant(facture.montant_total)}`,
              dejaPaye > 0 && `déjà payé ${ecrireMontant(dejaPaye)}`,
              `reste ${ecrireMontant(du)}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </DialogDescription>
        </DialogHeader>

        {avis && <Bandeau>{avis}</Bandeau>}
        {encaissable ? (
          <ChampsPaiement
            libelleMontant="Montant (F CFA)"
            saisie={saisie}
            du={du}
            erreurs={erreurs}
            onChange={(changement) => {
              setErreurs({});
              setSaisie((avant) => ({ ...avant, ...changement }));
            }}
          />
        ) : (
          <Bandeau ton="info">
            {facture.statut === 'payee'
              ? 'Cette facture est déjà payée.'
              : 'Cette facture ne peut plus être encaissée.'}
          </Bandeau>
        )}
        {payer.isError && (
          <Bandeau ton="anormal">
            {payer.error.message || "Le paiement n'a pas été enregistré."}{' '}
            Vérifiez le reste à payer avant de réessayer.
          </Bandeau>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onFermer}
            disabled={payer.isPending}
          >
            Fermer
          </Button>
          {encaissable && (
            <Button
              onClick={encaisser}
              isLoading={payer.isPending}
              disabled={payer.isPending}
            >
              Encaisser
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
