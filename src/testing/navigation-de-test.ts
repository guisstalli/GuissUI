import { useSyncExternalStore } from 'react';
import { vi } from 'vitest';

/**
 * `next/navigation` dont l'adresse VIT : `router.replace` change ce que lisent
 * `useSearchParams` et `usePathname`. Pour les pages dont l'adresse porte
 * l'onglet ou le filtre.
 *
 *   vi.mock('next/navigation', () => import('@/testing/navigation-de-test'));
 */
let adresse = new URL('http://app/');
let parametres: Record<string, string> = {};
let recherche = new URLSearchParams();
const abonnes = new Set<() => void>();

export function allerVers(href: string, params: Record<string, string> = {}) {
  parametres = { ...parametres, ...params };
  const suivante = new URL(href, adresse);
  if (suivante.search !== adresse.search) {
    recherche = new URLSearchParams(suivante.search);
  }
  adresse = suivante;
  abonnes.forEach((prevenir) => prevenir());
}
const abonner = (prevenir: () => void) => {
  abonnes.add(prevenir);
  return () => abonnes.delete(prevenir);
};

export const routeur = {
  push: vi.fn(),
  replace: vi.fn((href: string) => allerVers(href)),
  refresh: vi.fn(),
  back: vi.fn(),
};

export const useRouter = () => routeur;
export const useParams = () => parametres;
export const usePathname = () =>
  useSyncExternalStore(abonner, () => adresse.pathname);
export const useSearchParams = () =>
  useSyncExternalStore(abonner, () => recherche);
