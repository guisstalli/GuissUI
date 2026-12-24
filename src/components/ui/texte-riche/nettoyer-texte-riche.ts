import DOMPurify from 'dompurify';

/** Liste blanche du contrat, la même que celle du serveur. */
export const BALISES_TEXTE_RICHE = [
  'p',
  'br',
  'strong',
  'em',
  'u',
  'h2',
  'h3',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'figure',
  'figcaption',
  'blockquote',
] as const;

export const CLASSES_TEXTE_RICHE = ['ta-center', 'ta-right'] as const;

const ATTRIBUTS = ['href', 'src', 'alt', 'class'];
/** Balises dont le contenu disparaît avec elles. */
const SANS_CONTENU = ['script', 'style', 'svg', 'math', 'iframe', 'template'];
const LIEN = /^(https?:\/\/|mailto:|tel:)/i;
const CHEMIN_IMAGE = '/events/images/';

/** Vrai pour une image servie par la route `events/images/` de l'API. */
export function estImageEvenement(src: string): boolean {
  if (!/^(https?:\/\/|\/(?!\/))/i.test(src)) return false;
  try {
    // L'adresse est résolue d'abord : « .. » ne peut pas sortir du dossier.
    return new URL(src, 'http://relatif.invalid').pathname.includes(
      CHEMIN_IMAGE,
    );
  } catch {
    return false;
  }
}

function nettoyerClasses(element: Element) {
  const gardees = CLASSES_TEXTE_RICHE.filter((c) =>
    element.classList.contains(c),
  );
  if (gardees.length > 0) element.setAttribute('class', gardees.join(' '));
  else element.removeAttribute('class');
}

function nettoyerLien(lien: Element) {
  const href = lien.getAttribute('href') ?? '';
  if (!LIEN.test(href)) {
    lien.removeAttribute('href');
    return;
  }
  if (/^https?:/i.test(href)) {
    lien.setAttribute('target', '_blank');
    lien.setAttribute('rel', 'noopener noreferrer');
  }
}

/**
 * Texte de l'éditeur, prêt à être affiché.
 * Le serveur nettoie déjà : ceci est la seconde barrière, côté lecteur.
 */
export function nettoyerTexteRiche(html: string): string {
  // Sans navigateur, DOMPurify rend le texte TEL QUEL : on préfère ne rien rendre.
  if (!DOMPurify.isSupported) return '';
  const fragment = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [...BALISES_TEXTE_RICHE],
    ALLOWED_ATTR: ATTRIBUTS,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    FORBID_CONTENTS: SANS_CONTENU,
    RETURN_DOM_FRAGMENT: true,
  });
  if (!fragment) return '';
  fragment.querySelectorAll('[class]').forEach(nettoyerClasses);
  fragment.querySelectorAll('a').forEach(nettoyerLien);
  fragment.querySelectorAll('img').forEach((image) => {
    if (!estImageEvenement(image.getAttribute('src') ?? '')) image.remove();
  });
  const boite = document.createElement('div');
  boite.append(fragment);
  return boite.innerHTML;
}
