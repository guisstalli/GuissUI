import { redirect } from 'next/navigation';

import { paths } from '@/config/paths';

/** La fiche d'une facture a été retirée : les anciens liens mènent à la liste. */
export default function AncienneFicheFacture() {
  redirect(paths.billing.list.getHref());
}
