import { PageJournees } from '@/features/events/components/public/page-journees';

interface JourneesPageProps {
  searchParams: { passees?: string };
}

export default function JourneesPage({ searchParams }: JourneesPageProps) {
  return <PageJournees passees={searchParams.passees === '1'} />;
}
