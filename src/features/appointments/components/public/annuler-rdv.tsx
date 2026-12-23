'use client';

import Link from 'next/link';

import { TitreFocus } from '@/components/public/titre-focus/titre-focus';
import { paths } from '@/config/paths';

import { useCancelRdvPublic } from '../../api/cancel-rdv-public';
import { oublierDemande } from '../../utils/demande-gardee';

/** Rien n'est annulé à l'ouverture du lien : il faut appuyer sur le bouton. */
export function AnnulerRdv({ token }: { token: string }) {
  const annulation = useCancelRdvPublic({
    onSuccess: () => oublierDemande(token),
  });
  const reprendre = paths.rdv.publicBooking.getHref();

  if (annulation.isSuccess) {
    return (
      <div className="c page">
        <div className="pile">
          <TitreFocus className="se titre-page">Rendez-vous annulé</TitreFocus>
          <p className="le">Vous pouvez en reprendre un quand vous voulez.</p>
          <Link className="bt" href={reprendre}>
            Prendre un autre rendez-vous
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="c page">
      <div className="pile">
        <h1 className="se titre-page">Annuler votre rendez-vous ?</h1>
        <p className="le" style={{ maxWidth: '44ch' }}>
          L’heure sera rendue à une autre personne.
        </p>
        {annulation.error ? (
          <p className="alerte max-w-[620px]" role="alert">
            {annulation.error.message}
          </p>
        ) : null}
        <div className="actions">
          <button
            type="button"
            className="bt"
            disabled={annulation.isPending || !token}
            onClick={() => annulation.mutate(token)}
          >
            {annulation.isPending ? 'Annulation…' : 'Annuler ce rendez-vous'}
          </button>
          <Link className="bt s" href={reprendre}>
            Garder mon rendez-vous
          </Link>
        </div>
      </div>
    </div>
  );
}
