import Link from 'next/link';

import { paths } from '@/config/paths';
import { SITE_PUBLIC } from '@/config/site-public';

export function DemanderJournee() {
  return (
    <section aria-labelledby="titre-demande" className="pt-[88px]">
      <div className="filet flex flex-wrap items-center justify-between gap-x-14 gap-y-8">
        <div className="pile" style={{ flex: '1 1 320px', gap: 14 }}>
          <h2 className="se h2" id="titre-demande">
            Pas de journée près de chez vous ?
          </h2>
          <p className="mu" style={{ maxWidth: '48ch' }}>
            Une école, une entreprise, un syndicat ou un quartier peut en
            demander une. Vous pouvez aussi venir au centre, sur rendez-vous.
          </p>
        </div>
        <div className="actions">
          <a className="bt" href={SITE_PUBLIC.demanderJournee}>
            Demander une journée
          </a>
          <Link className="bt s" href={paths.rdv.publicBooking.getHref()}>
            Prendre rendez-vous
          </Link>
        </div>
      </div>
    </section>
  );
}
