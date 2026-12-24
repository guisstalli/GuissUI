'use client';

import { REGIONS } from '@/features/drivers/types/schemas';
import { PageInscription } from '@/features/events/components/public/page-inscription';

/** Assemble la journée et les régions du dossier conducteur, côté navigateur. */
export function InscriptionJourneeClient({ slug }: { slug: string }) {
  return <PageInscription slug={slug} regions={REGIONS} />;
}
