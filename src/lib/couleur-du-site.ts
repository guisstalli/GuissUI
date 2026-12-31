import { z } from 'zod';

import { clientEnv } from '@/config/env';

const reponseSchema = z.object({ couleur: z.enum(['bleu', 'noir']) });

export type CouleurDuSite = z.infer<typeof reponseSchema>['couleur'];

const PAR_DEFAUT: CouleurDuSite = 'bleu';
const DELAI_MS = 1500;
const FRAICHEUR_S = 60;

/**
 * Couleur choisie dans l'administration du site public, pour que les pages de
 * rendez-vous et d'inscription prennent la même. Côté serveur seulement. Un site
 * injoignable ne doit pas empêcher de prendre rendez-vous : on reste en bleu.
 */
export async function couleurDuSite(): Promise<CouleurDuSite> {
  if (!clientEnv.SITE_PUBLIC_URL) return PAR_DEFAUT;
  try {
    const reponse = await fetch(
      `${clientEnv.SITE_PUBLIC_URL}/api/v1/apparence`,
      {
        next: { revalidate: FRAICHEUR_S },
        signal: AbortSignal.timeout(DELAI_MS),
      },
    );
    if (!reponse.ok) return PAR_DEFAUT;
    return reponseSchema.parse(await reponse.json()).couleur;
  } catch {
    return PAR_DEFAUT;
  }
}
