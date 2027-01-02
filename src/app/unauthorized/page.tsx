import { AccesRefuse } from './acces-refuse';

export default function UnauthorizedPage({
  searchParams,
}: {
  searchParams: { droit?: string | string[] };
}) {
  const { droit } = searchParams;
  return <AccesRefuse droit={typeof droit === 'string' ? droit : undefined} />;
}
