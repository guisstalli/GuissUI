'use client';

import { FileText } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { paths } from '@/config/paths';
import type { RendezVous } from '@/features/appointments/types/schemas';
import { nomPatient } from '@/features/appointments/utils/statuts';
import { useFactureDuRdv } from '@/features/billing/api/get-facture-du-rdv';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

/**
 * « Facture émise », ou « Facturer » pour qui tient la caisse. L'API ne donne
 * pas cette information dans la liste des rendez-vous : une lecture par
 * rendez-vous honoré.
 */
export function FactureDuRdv({ rdv }: { rdv: RendezVous }) {
  const voit = useHasCapability(CAPABILITY.BILLING_VIEW);
  const facture = useHasCapability(CAPABILITY.BILLING_MANAGE);
  const { data, isError, isPending } = useFactureDuRdv(voit ? rdv.id : null);

  if (!voit || isPending) return null;
  // Sans réponse, proposer « Facturer » ferait une seconde facture.
  if (isError) {
    return (
      <span className="text-xs text-muted-foreground">
        Facture indisponible
      </span>
    );
  }
  if (data && data.statut !== 'brouillon') {
    return <Badge variant="neutre">Facture émise</Badge>;
  }
  if (!facture) return null;
  return (
    <Button variant="outline" asChild>
      <Link
        href={paths.billing.list.getHref({ rdv: rdv.id })}
        aria-label={`Facturer ${nomPatient(rdv)}`}
      >
        <FileText aria-hidden="true" />
        Facturer
      </Link>
    </Button>
  );
}
