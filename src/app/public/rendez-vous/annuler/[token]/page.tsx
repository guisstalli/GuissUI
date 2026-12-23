import { AnnulerRdv } from '@/features/appointments/components/public/annuler-rdv';

export default function AnnulerRendezVousPage({
  params,
}: {
  params: { token: string };
}) {
  return <AnnulerRdv token={params.token} />;
}
