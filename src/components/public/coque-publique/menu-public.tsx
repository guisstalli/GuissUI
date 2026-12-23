import Link from 'next/link';

import { MENU_PUBLIC, type RubriquePublique } from '@/config/site-public';

interface MenuPublicProps {
  rubrique?: RubriquePublique;
  onChoix?: () => void;
}

/** Les liens du menu, partagés par l'en-tête et le menu du téléphone. */
export function MenuPublic({ rubrique, onChoix }: MenuPublicProps) {
  return MENU_PUBLIC.map((entree) => (
    <Link
      key={entree.libelle}
      href={entree.href}
      aria-current={
        rubrique && entree.rubrique === rubrique ? 'page' : undefined
      }
      onClick={onChoix}
    >
      {entree.libelle}
    </Link>
  ));
}
