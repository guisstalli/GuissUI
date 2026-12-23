import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useBookAppointment } from '../api/book-appointment';
import { useCancelRdvPublic } from '../api/cancel-rdv-public';
import type {
  RendezVousConfirmation,
  ReservationInput,
} from '../types/schemas';

export interface DemandeEnvoyee {
  confirmation: RendezVousConfirmation;
  /** La saisie : l'API ne renvoie ni le nom ni le téléphone. */
  saisie: ReservationInput;
  motif: string;
  /** Jeton d'une première demande qui n'a pas pu être annulée. */
  ancienneRestante: string | null;
}

/**
 * Envoi d'une demande de rendez-vous.
 *
 * « Changer l'heure » envoie la nouvelle demande PUIS annule l'ancienne : si la
 * nouvelle est refusée, la personne garde la place qu'elle avait.
 */
export function useDemandeRdv() {
  const queryClient = useQueryClient();
  const [envoyee, setEnvoyee] = useState<DemandeEnvoyee | null>(null);
  const [aRemplacer, setARemplacer] = useState<string | null>(null);
  const reservation = useBookAppointment();
  const annulation = useCancelRdvPublic();

  const envoyer = async (saisie: ReservationInput, motif: string) => {
    let confirmation: RendezVousConfirmation;
    try {
      confirmation = await reservation.mutateAsync(saisie);
    } catch {
      // Le message est dans `erreur`. L'heure a pu être prise entre-temps.
      void queryClient.invalidateQueries({
        queryKey: ['rdv', 'disponibilites'],
      });
      return;
    }
    let ancienneRestante: string | null = null;
    if (aRemplacer) {
      try {
        await annulation.mutateAsync(aRemplacer);
      } catch {
        ancienneRestante = aRemplacer;
      }
    }
    setARemplacer(null);
    setEnvoyee({ confirmation, saisie, motif, ancienneRestante });
  };

  const changerHeure = () => {
    if (!envoyee) return;
    setARemplacer(envoyee.confirmation.token_annulation);
    setEnvoyee(null);
    reservation.reset();
  };

  return {
    envoyee,
    envoyer,
    changerHeure,
    enRemplacement: aRemplacer !== null,
    enCours: reservation.isPending || annulation.isPending,
    erreur: reservation.error?.message ?? '',
  };
}
