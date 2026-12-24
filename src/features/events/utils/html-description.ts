import DOMPurify from 'dompurify';

/** Liste blanche partagée avec le serveur, qui nettoie de nouveau à l'écriture. */
const BALISES = [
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
];
const ALIGNEMENTS = ['ta-center', 'ta-right'];
const LIEN_PERMIS = /^(https?:\/\/|mailto:|tel:)/i;
const IMAGE_PERMISE =
  /^(https?:\/\/[^/]+)?\/[\w/-]*events\/images\/[\w-]+\/\d+\.webp$/i;

const ATTRIBUTS: Record<string, string[]> = {
  A: ['href'],
  IMG: ['src', 'alt'],
};

export const lienPermis = (lien: string) => LIEN_PERMIS.test(lien);

function nettoyerElement(element: Element): void {
  const permis = [...(ATTRIBUTS[element.tagName] ?? []), 'class'];
  for (const { name } of Array.from(element.attributes)) {
    if (!permis.includes(name)) element.removeAttribute(name);
  }
  const classe = ALIGNEMENTS.find((c) => element.classList.contains(c));
  if (classe) element.setAttribute('class', classe);
  else element.removeAttribute('class');
}

/** Ne garde que les balises et attributs autorisés dans une description. */
export function nettoyerHtml(html: string): string {
  const corps = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: BALISES,
    ALLOWED_ATTR: ['href', 'src', 'alt', 'class'],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    RETURN_DOM: true,
  });
  if (!corps) return '';
  corps.querySelectorAll('*').forEach(nettoyerElement);
  corps.querySelectorAll('a').forEach((a) => {
    if (!lienPermis(a.getAttribute('href') ?? '')) {
      a.replaceWith(...Array.from(a.childNodes));
    }
  });
  corps.querySelectorAll('img').forEach((img) => {
    if (IMAGE_PERMISE.test(img.getAttribute('src') ?? '')) return;
    (img.closest('figure') ?? img).remove();
  });
  return corps.innerHTML;
}

/** Contenu réellement enregistré : un éditeur vide donne une chaîne vide. */
export function htmlAEnregistrer(html: string): string {
  const propre = nettoyerHtml(html);
  const vide = compterMots(propre) === 0 && !propre.includes('<img');
  return vide ? '' : propre;
}

const enDocument = (html: string) =>
  new DOMParser().parseFromString(html, 'text/html');

export function compterMots(html: string): number {
  // Une espace entre blocs : « fin.</p><p>Début » compte pour deux mots.
  const texte = enDocument(html.replace(/</g, ' <')).body.textContent ?? '';
  return texte.split(/\s+/).filter(Boolean).length;
}

/** Ancienne description en texte brut, rendue en paragraphes échappés. */
export function texteEnHtml(texte: string): string {
  const zone = document.createElement('div');
  for (const ligne of texte.split(/\n+/).filter((l) => l.trim())) {
    const p = document.createElement('p');
    p.textContent = ligne.trim();
    zone.append(p);
  }
  return zone.innerHTML;
}

function renommer(element: Element, balise: string): Element {
  const nouveau = element.ownerDocument.createElement(balise);
  if (element.className) nouveau.className = element.className;
  nouveau.append(...Array.from(element.childNodes));
  element.replaceWith(nouveau);
  return nouveau;
}

/** Word écrit ses listes en paragraphes « MsoListParagraph » avec une fausse puce. */
function refaireListesWord(corps: HTMLElement): void {
  corps
    .querySelectorAll<HTMLElement>(
      'p[class*="MsoListParagraph"], p[style*="mso-list"]',
    )
    .forEach((p) => {
      const puce = Array.from(p.querySelectorAll('span')).find((s) =>
        /mso-list:\s*ignore/i.test(s.getAttribute('style') ?? ''),
      );
      if (!puce) return;
      const balise = /^\s*(\d+|[a-z])[.)]/i.test(puce.textContent ?? '')
        ? 'ol'
        : 'ul';
      puce.remove();
      const precedent = p.previousElementSibling;
      const liste =
        precedent?.tagName === balise.toUpperCase() &&
        precedent.hasAttribute('data-word')
          ? precedent
          : p.ownerDocument.createElement(balise);
      if (liste !== precedent) {
        liste.setAttribute('data-word', '');
        p.before(liste);
      }
      liste.append(p);
      renommer(p, 'li').removeAttribute('class');
    });
}

/** Gras, italique et souligné écrits en style plutôt qu'en balise. */
function styleEnBalises(corps: HTMLElement): void {
  corps.querySelectorAll<HTMLElement>('span[style]').forEach((span) => {
    const { fontWeight, fontStyle, textDecoration } = span.style;
    const balises = [
      (fontWeight === 'bold' || Number(fontWeight) >= 600) && 'strong',
      fontStyle === 'italic' && 'em',
      textDecoration.includes('underline') && 'u',
    ].filter((b): b is string => Boolean(b));
    for (const balise of balises) {
      const enveloppe = span.ownerDocument.createElement(balise);
      enveloppe.append(...Array.from(span.childNodes));
      span.append(enveloppe);
    }
  });
}

/** Texte collé depuis Word, Google Docs ou une page web, ramené à nos balises. */
export function nettoyerCollage(html: string): string {
  const { body } = enDocument(html.replace(/<!--[\s\S]*?-->/g, ''));
  body
    .querySelectorAll('style, script, title, meta, link, xml')
    .forEach((e) => e.remove());
  refaireListesWord(body);
  styleEnBalises(body);
  body.querySelectorAll<HTMLElement>('p, h1, h2, h3, h4, div').forEach((e) => {
    const sens = e.style.textAlign || e.getAttribute('align');
    e.className = sens === 'center' || sens === 'right' ? `ta-${sens}` : '';
  });
  body.querySelectorAll<HTMLElement>('b, strong').forEach((b) => {
    // Google Docs entoure tout le texte d'un <b style="font-weight:normal">.
    if (['normal', '400'].includes(b.style.fontWeight)) {
      b.replaceWith(...Array.from(b.childNodes));
    } else if (b.tagName === 'B') renommer(b, 'strong');
  });
  body.querySelectorAll('i').forEach((i) => renommer(i, 'em'));
  body.querySelectorAll('h1').forEach((h) => renommer(h, 'h2'));
  body.querySelectorAll('h4, h5, h6').forEach((h) => renommer(h, 'h3'));
  body.querySelectorAll('tr').forEach((ligne) => {
    const cellules = Array.from(ligne.children, (c) => c.textContent?.trim());
    ligne.replaceChildren(cellules.filter(Boolean).join(' | '));
    renommer(ligne, 'p');
  });
  // Paragraphes vides : c'est ainsi que Word espace ses blocs.
  body.querySelectorAll('p').forEach((p) => {
    if (!p.textContent?.trim() && !p.querySelector('img')) p.remove();
  });
  return nettoyerHtml(body.innerHTML);
}
