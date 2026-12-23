'use client';

import Link from 'next/link';

import { TitreFocus } from '@/components/public/titre-focus/titre-focus';
import { heureCourte } from '@/components/ui/affiche/affiche';
import { paths } from '@/config/paths';
import { CENTRE_PUBLIC } from '@/config/site-public';
import { refusServeur } from '@/lib/refus-serveur';
import { dateLongue, enMajuscule } from '@/utils/dates-fr';

import { useConfirmReschedulePublic } from '../../api/confirm-reschedule-public';
import type { RendezVousConfirmation } from '../../types/schemas';

function NouvelleHeure({ rdv }: { rdv: RendezVousConfirmation }) {
  return (
    <div className="pile">
      <TitreFocus className="se titre-page">Nouvelle heure prise</TitreFocus>
      <p className="le">
        {rdv.statut === 'confirme'
          ? 'Votre rendez-vous est déplacé.'
          : 'Votre rendez-vous est déplacé. Le centre doit encore le confirmer.'}
      </p>
      <dl className="fa w-full max-w-[620px]">
        <div>
          <dt>Quand</dt>
          <dd>
            {enMajuscule(dateLongue(rdv.date, { annee: true }))} à{' '}
            {heureCourte(rdv.heure_debut)}
          </dd>
        </div>
        <div>
          <dt>Numéro</dt>
          <dd>
            <strong>{rdv.numero_rdv}</strong>, à garder
          </dd>
        </div>
        <div>
          <dt>Adresse</dt>
          <dd>{CENTRE_PUBLIC.adresse}</dd>
        </div>
      </dl>
    </div>
  );
}

/** Rien n'est déplacé à l'ouverture du lien : il faut appuyer sur le bouton. */
export function ConfirmerNouvelleHeure({ token }: { token: string }) {
  const { mutate, data, isPending, error } = useConfirmReschedulePublic(token);
  const refus = refusServeur(error);

  if (data) {
    return (
      <div className="c page">
        <NouvelleHeure rdv={data} />
      </div>
    );
  }
  return (
    <div className="c page">
      <div className="pile">
        {error ? (
          <>
            <TitreFocus className="se titre-page">
              {refus ? 'Ce lien n’a pas marché' : 'Pas de réponse du serveur'}
            </TitreFocus>
            <p className="alerte max-w-[620px]" role="alert">
              {refus
                ? refus.message
                : 'Nous ne savons pas si l’heure a changé.'}
            </p>
            <p className="mu">
              {refus
                ? 'Pour connaître l’heure de votre rendez-vous ou en changer, appelez le centre au'
                : 'Réessayez, ou appelez le centre au'}{' '}
              <a href={CENTRE_PUBLIC.telephoneHref}>
                {CENTRE_PUBLIC.telephone}
              </a>
              .
            </p>
          </>
        ) : (
          <>
            <h1 className="se titre-page">Changer l’heure du rendez-vous ?</h1>
            <p className="le" style={{ maxWidth: '44ch' }}>
              Appuyez sur le bouton pour prendre la nouvelle heure. Ce lien ne
              marche que quelques minutes.
            </p>
          </>
        )}
        <div className="actions">
          {!refus || refus.reessayable ? (
            <button
              type="button"
              className="bt"
              disabled={isPending || !token}
              onClick={() => mutate()}
            >
              {isPending
                ? 'Envoi…'
                : error
                  ? 'Réessayer'
                  : 'Prendre la nouvelle heure'}
            </button>
          ) : null}
          {refus ? (
            <Link className="bt s" href={paths.rdv.publicBooking.getHref()}>
              Prendre un autre rendez-vous
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
