'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button/button';
import { useNotifications } from '@/components/ui/notifications';
import { deconnecter, useSession } from '@/lib/auth';
import { resteUnBrouillon } from '@/lib/brouillons-examen';

import { useLogoutAll } from '../api/logout-all';

type Portee = 'cet-appareil' | 'tous';

/** Sans réseau, on reste connecté : le dire, la personne croirait être partie. */
const quitter = () =>
  deconnecter().catch(() =>
    useNotifications.getState().addNotification({
      type: 'error',
      title: 'Déconnexion impossible',
      message: 'Vérifiez la connexion internet, puis réessayez.',
    }),
  );

/**
 * Déconnexion de cet appareil, ou de tous. La seconde n'existe pas avec le
 * compte unique : ses sessions se ferment sur la page du compte.
 */
export function Deconnexion() {
  const { data: session } = useSession();
  const [demande, setDemande] = useState<Portee | null>(null);
  const [brouillon, setBrouillon] = useState(false);
  const { mutate: fermerPartout, isPending } = useLogoutAll({
    onSuccess: () => void quitter(),
  });

  const demander = (portee: Portee) => {
    const brouillonPresent = resteUnBrouillon();
    // Rien à perdre sur cet appareil : pas de question.
    if (portee === 'cet-appareil' && !brouillonPresent) {
      void quitter();
      return;
    }
    setBrouillon(brouillonPresent);
    setDemande(portee);
  };

  if (demande) {
    return (
      <div
        role="group"
        aria-label="Confirmer la déconnexion"
        className="flex flex-wrap items-center gap-2"
      >
        <p className="text-[13px]">
          {demande === 'tous'
            ? 'Fermer toutes vos sessions ?'
            : 'Se déconnecter ?'}
          {brouillon &&
            ' Un examen non enregistré reste sur ce poste : il sera effacé.'}
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => setDemande(null)}
        >
          Non
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={isPending}
          onClick={() =>
            demande === 'tous' ? fermerPartout() : void quitter()
          }
        >
          Déconnecter
        </Button>
      </div>
    );
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => demander('cet-appareil')}
      >
        Se déconnecter
      </Button>
      {!session?.compteUrl && (
        <Button
          type="button"
          variant="outline"
          onClick={() => demander('tous')}
        >
          Déconnecter tous mes appareils
        </Button>
      )}
    </>
  );
}
