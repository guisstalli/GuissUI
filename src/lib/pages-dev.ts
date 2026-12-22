/** Page de contrôle réservée au développement : introuvable en production,
 *  sauf drapeau explicite NEXT_PUBLIC_ENABLE_DEV_PAGES=true. */
export function pagesDevActives(): boolean {
  return (
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PUBLIC_ENABLE_DEV_PAGES === 'true'
  );
}
