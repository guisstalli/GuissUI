import Link from 'next/link';
import { redirect } from 'next/navigation';

import { paths } from '@/config/paths';
import { CENTRE_PUBLIC, SITE_PUBLIC } from '@/config/site-public';

interface JourneesPageProps {
  searchParams: { passees?: string };
}

/** L'agenda des journées est tenu par le site public ; les fiches restent ici. */
export default function JourneesPage({ searchParams }: JourneesPageProps) {
  if (SITE_PUBLIC.journees) {
    const ancre = searchParams.passees === '1' ? '#passees' : '';
    redirect(`${SITE_PUBLIC.journees}${ancre}`);
  }
  return (
    <div className="c page">
      <div className="pile">
        <h1 className="se titre-page">Journées de dépistage</h1>
        <p className="le" style={{ maxWidth: '44ch' }}>
          Pour connaître les prochaines dates, appelez le centre au{' '}
          <a href={CENTRE_PUBLIC.telephoneHref}>{CENTRE_PUBLIC.telephone}</a>.
          Vous pouvez aussi venir sur rendez-vous.
        </p>
        <Link className="bt" href={paths.rdv.publicBooking.getHref()}>
          Prendre rendez-vous
        </Link>
      </div>
    </div>
  );
}
