import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

import { rtlRender, screen } from '@/testing/test-utils';

import { nettoyerTexteRiche } from '../nettoyer-texte-riche';
import { TexteRiche } from '../texte-riche';

const IMAGE =
  'https://api.exemple.test/api/v1/events/images/8b1f0a52-0000-4000-8000-000000000001/1600.webp';

describe('nettoyerTexteRiche', () => {
  test('garde toutes les balises du contrat', () => {
    const html =
      '<h2>Titre</h2><h3>Sous-titre</h3><p><strong>a</strong><em>b</em><u>c</u><br>d</p>' +
      '<ul><li>e</li></ul><ol><li>f</li></ol><blockquote>g</blockquote>' +
      `<figure><img src="${IMAGE}" alt="Une lampe"><figcaption>Photo</figcaption></figure>`;
    expect(nettoyerTexteRiche(html)).toBe(html);
  });

  test.each([
    ['script', '<p>a</p><script>alert(1)</script>', '<p>a</p>'],
    ['gestionnaire', '<p onclick="x()">a</p>', '<p>a</p>'],
    ['style', '<p style="color:red">a</p>', '<p>a</p>'],
    ['balise hors liste', '<h1>a</h1><div>b</div>', 'ab'],
    ['identifiant', '<p id="x" data-a="b" aria-label="c">a</p>', '<p>a</p>'],
    ['cadre', '<iframe src="https://a.test"></iframe><p>a</p>', '<p>a</p>'],
    ['svg', '<svg><a href="javascript:x">a</a></svg><p>b</p>', '<p>b</p>'],
  ])('retire : %s', (_, sale, propre) => {
    expect(nettoyerTexteRiche(sale)).toBe(propre);
  });

  test('ne garde que les classes d’alignement', () => {
    expect(
      nettoyerTexteRiche(
        '<p class="ta-center fixed">a</p><p class="big">b</p>',
      ),
    ).toBe('<p class="ta-center">a</p><p>b</p>');
  });

  test.each(['https://a.test/x', 'mailto:a@b.sn', 'tel:+221781753030'])(
    'garde le lien %s',
    (href) => {
      expect(nettoyerTexteRiche(`<a href="${href}">a</a>`)).toContain(
        `href="${href}"`,
      );
    },
  );

  test.each([
    'javascript:alert(1)',
    'data:text/html,x',
    '/interne',
    '//a.test',
  ])('retire l’adresse %s', (href) => {
    expect(nettoyerTexteRiche(`<a href="${href}">a</a>`)).toBe('<a>a</a>');
  });

  test('un lien web s’ouvre à part, sans donner la main sur la page', () => {
    const lien = nettoyerTexteRiche('<a href="https://a.test">a</a>');
    expect(lien).toContain('target="_blank"');
    expect(lien).toContain('rel="noopener noreferrer"');
    expect(nettoyerTexteRiche('<a href="tel:33">a</a>')).not.toContain(
      'target',
    );
  });

  test.each([
    'https://ailleurs.test/photo.jpg',
    'https://ailleurs.test/photo.jpg?x=/events/images/',
    'https://a.test/events/images/../../secret.webp',
    'data:image/png;base64,AAAA',
    'http://[mauvais',
  ])('retire l’image %s', (src) => {
    expect(nettoyerTexteRiche(`<p>a</p><img src="${src}" alt="x">`)).toBe(
      '<p>a</p>',
    );
  });

  test('garde une image servie par une adresse relative', () => {
    const html = '<img src="/api/v1/events/images/abc/640.webp" alt="x">';
    expect(nettoyerTexteRiche(html)).toBe(html);
  });
});

describe('TexteRiche', () => {
  test('affiche le texte nettoyé', () => {
    rtlRender(<TexteRiche html="<h2>À apporter</h2><script>x</script>" />);
    expect(
      screen.getByRole('heading', { name: 'À apporter' }),
    ).toBeInTheDocument();
  });

  test('ne rend rien sans texte', () => {
    const { container } = rtlRender(<TexteRiche html="<script>x</script>" />);
    expect(container).toBeEmptyDOMElement();
  });

  test('côté serveur, n’envoie jamais un texte non nettoyé', () => {
    expect(
      renderToString(<TexteRiche html="<p>a</p><script>x</script>" />),
    ).toBe('');
  });

  test('sans navigateur, le nettoyage rend un texte vide', async () => {
    vi.resetModules();
    vi.doMock('dompurify', () => ({ default: { isSupported: false } }));
    const { nettoyerTexteRiche: nettoyer } = await import(
      '../nettoyer-texte-riche'
    );
    expect(nettoyer('<p>a</p>')).toBe('');
    vi.doUnmock('dompurify');
  });
});
