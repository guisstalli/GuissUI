'use client';

import Link from 'next/link';

import { TitreFocus } from '@/components/public/titre-focus/titre-focus';
import { paths } from '@/config/paths';

import { useCancelRegistrationPublic } from '../../api/cancel-registration-public';

/** Rien n'est annulé à l'ouverture du lien : il faut appuyer sur le bouton. */
export function AnnulerInscription({ token }: { token: string }) {
  const annulation = useCancelRegistrationPublic(token);
  const journees = paths.events.publicList.getHref();

  if (annulation.isSuccess) {
    return (
      <div className="c page">
        <div className="pile">
          <TitreFocus className="se titre-page">Inscription annulée</TitreFocus>
          <p className="le">
            Votre place est rendue. Merci de nous avoir prévenus.
          </p>
          <Link className="bt" href={journees}>
            Voir les journées
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="c page">
      <div className="pile">
        <h1 className="se titre-page">Annuler votre inscription ?</h1>
        <p className="le" style={{ maxWidth: '44ch' }}>
          Votre place sera donnée à une autre personne.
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
            disabled={annulation.isPending}
            onClick={() => annulation.mutate()}
          >
            {annulation.isPending ? 'Annulation…' : 'Annuler mon inscription'}
          </button>
          <Link className="bt s" href={journees}>
            Garder ma place
          </Link>
        </div>
      </div>
    </div>
  );
}
