import { z } from 'zod';

/**
 * Site d'un nouveau patient : on le choisit, ou on dit pourquoi il est inconnu.
 * Jamais de valeur par défaut (l'API refuse une fiche sans l'un des deux).
 */
export const champsSitePatient = {
  site: z.number().nullable().optional(),
  site_inconnu_motif: z.string().max(255).nullable().optional(),
};

export interface SitePatient {
  site?: number | null;
  /** `null` ou absent : le site est attendu. Une chaîne : « site inconnu ». */
  site_inconnu_motif?: string | null;
}

export function exigerSitePatient(
  { site, site_inconnu_motif: motif }: SitePatient,
  ctx: z.RefinementCtx,
  prefixe: string[] = [],
): void {
  if (typeof motif === 'string') {
    if (motif.trim()) return;
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Indiquez pourquoi le site est inconnu',
      path: [...prefixe, 'site_inconnu_motif'],
    });
    return;
  }
  if (site) return;
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    message: 'Choisissez le site, ou cochez « Site inconnu »',
    path: [...prefixe, 'site'],
  });
}

/** L'API refuse un site ET un motif : un seul des deux part. */
export function sitePatientPourApi({
  site,
  site_inconnu_motif: motif,
}: SitePatient): SitePatient {
  if (typeof motif === 'string') return { site_inconnu_motif: motif.trim() };
  return site ? { site } : {};
}
