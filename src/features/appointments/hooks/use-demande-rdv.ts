import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { refusServeur } from '@/lib/refus-serveur';

import { useBookAppointment } from '../api/book-appointment';
import { useChangeRdvPublic } from '../api/change-rdv-public';
import type { ReservationInput } from '../types/schemas';
import {
  type DemandeGardee,
  garderDemande,
  lireDemande,
} from '../utils/demande-gardee';

export interface DemandeEnvoyee {
  confirmation: DemandeGardee;
  /**
   * Ce que la personne a écrit : l'API ne le renvoie pas, et il n'est gardé
   * nulle part. Absent après un rechargement.
   */
  saisie?: { nom: string; telephone: string; motif: string };
}

const SANS_REPONSE =
  'Le serveur n’a pas répondu. Vérifiez la connexion, puis réessayez.';

const messageDe = (erreur: Error | null) =>
  erreur ? (refusServeur(erreur)?.message ?? SANS_REPONSE) : '';

/** Envoi d'une demande de rendez-vous, puis changement de son heure. */
export function useDemandeRdv() {
  const queryClient = useQueryClient();
  const [envoyee, setEnvoyee] = useState<DemandeEnvoyee | null>(null);
  const [enChangement, setEnChangement] = useState(false);
  const reservation = useBookAppointment();
  const changement = useChangeRdvPublic();

  // Après le premier rendu : le serveur ne connaît pas la mémoire de l'onglet.
  useEffect(() => {
    const confirmation = lireDemande();
    if (confirmation) setEnvoyee({ confirmation });
  }, []);

  const retenir = (demande: DemandeEnvoyee) => {
    garderDemande(demande.confirmation);
    setEnvoyee(demande);
    setEnChangement(false);
  };

  const envoyer = (data: ReservationInput, motif: string) =>
    reservation.mutate(data, {
      onSuccess: (confirmation) =>
        retenir({
          confirmation,
          saisie: {
            nom: `${data.patient_prenom} ${data.patient_nom}`.trim(),
            telephone: data.patient_phone,
            motif,
          },
        }),
      // L'heure a pu être prise entre-temps.
      onError: () =>
        void queryClient.invalidateQueries({
          queryKey: ['rdv', 'disponibilites'],
        }),
    });

  const changer = (date: string, heure_debut: string) => {
    if (!envoyee) return;
    changement.mutate(
      { token: envoyee.confirmation.token_annulation, date, heure_debut },
      {
        onSuccess: (confirmation) => retenir({ ...envoyee, confirmation }),
      },
    );
  };

  return {
    envoyee,
    enChangement,
    envoyer,
    changer,
    ouvrirChangement: () => {
      changement.reset();
      setEnChangement(true);
    },
    garderHeure: () => setEnChangement(false),
    autreDemande: () => {
      reservation.reset();
      setEnvoyee(null);
    },
    enCours: reservation.isPending || changement.isPending,
    erreur: messageDe(enChangement ? changement.error : reservation.error),
  };
}
