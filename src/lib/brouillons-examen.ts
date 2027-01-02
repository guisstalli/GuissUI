import { z } from 'zod';

import { env } from '@/config/env';

/**
 * Brouillons de saisie d'examen.
 *
 * `sessionStorage` UNIQUEMENT, jamais `localStorage` : les postes sont partagés
 * et ce sont des données de santé. Le brouillon disparaît avec l'onglet, à la
 * déconnexion volontaire, après enregistrement, et au plus tard à son échéance.
 * Il ne contient ni nom ni numéro de patient : l'examen et l'utilisateur par
 * leur identifiant, et les seuls champs modifiés.
 */
const PREFIXE = 'guiss.brouillon.examen.';
const MINUTE_MS = 60_000;

const BrouillonSchema = z.object({
  enregistreLe: z.number(),
  /** bloc → champ → valeur saisie, et valeur du serveur au moment de la saisie. */
  blocs: z.record(
    z.record(z.object({ valeur: z.unknown(), base: z.unknown() })),
  ),
});

export type BlocsBrouillon = z.infer<typeof BrouillonSchema>['blocs'];
export type Brouillon = z.infer<typeof BrouillonSchema>;

export interface IdentiteBrouillon {
  type: 'adulte' | 'enfant';
  examenId: number;
  utilisateurId: string;
}

export const cleBrouillon = (identite: IdentiteBrouillon): string =>
  `${PREFIXE}${identite.type}.${identite.examenId}.${identite.utilisateurId}`;

const dureeMs = () => env.BROUILLON_EXAMEN_DUREE_MINUTES * MINUTE_MS;

/** 0 minute = brouillons désactivés. */
export const brouillonsActifs = (): boolean => dureeMs() > 0;

function stockage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null; // stockage interdit par le navigateur
  }
}

function lireCle(cle: string): Brouillon | null {
  try {
    const brut = stockage()?.getItem(cle);
    const lu = BrouillonSchema.safeParse(JSON.parse(brut ?? 'null'));
    if (lu.success && Date.now() - lu.data.enregistreLe < dureeMs()) {
      return lu.data;
    }
    // Périmé ou illisible : ne pas laisser une donnée de santé sur le poste.
    stockage()?.removeItem(cle);
    return null;
  } catch {
    return null;
  }
}

function clesBrouillons(): string[] {
  const zone = stockage();
  if (!zone) return [];
  return Array.from({ length: zone.length }, (_, i) => zone.key(i)).filter(
    (cle): cle is string => cle?.startsWith(PREFIXE) ?? false,
  );
}

export function lireBrouillon(identite: IdentiteBrouillon): Brouillon | null {
  return brouillonsActifs() ? lireCle(cleBrouillon(identite)) : null;
}

export function ecrireBrouillon(
  identite: IdentiteBrouillon,
  blocs: BlocsBrouillon,
): void {
  if (!brouillonsActifs()) return;
  try {
    stockage()?.setItem(
      cleBrouillon(identite),
      JSON.stringify({ enregistreLe: Date.now(), blocs } satisfies Brouillon),
    );
  } catch {
    // Quota atteint : le brouillon est un filet, il ne doit jamais bloquer la saisie.
  }
}

export function effacerBrouillon(identite: IdentiteBrouillon): void {
  stockage()?.removeItem(cleBrouillon(identite));
}

/** Un examen non enregistré attend-il encore dans cet onglet ? */
export const resteUnBrouillon = (): boolean =>
  brouillonsActifs() && clesBrouillons().some((cle) => lireCle(cle) !== null);

/** Déconnexion volontaire : rien ne reste sur le poste. */
export function effacerTousLesBrouillons(): void {
  clesBrouillons().forEach((cle) => stockage()?.removeItem(cle));
}

/** Retire les brouillons périmés, y compris quand plus personne n'est connecté. */
export function purgerBrouillonsPerimes(): void {
  clesBrouillons().forEach(lireCle);
}

/** Retire les brouillons périmés et ceux d'un autre utilisateur du même onglet. */
export function purgerBrouillons(utilisateurId: string): void {
  purgerBrouillonsPerimes();
  clesBrouillons()
    .filter((cle) => !cle.endsWith(`.${utilisateurId}`))
    .forEach((cle) => stockage()?.removeItem(cle));
}
