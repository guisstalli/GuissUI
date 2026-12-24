import { ConfirmerNouvelleHeure } from '@/features/appointments/components/public/confirmer-nouvelle-heure';

export default function ConfirmerReplanificationPage({
  params,
}: {
  params: { token: string };
}) {
  return <ConfirmerNouvelleHeure token={params.token} />;
}
