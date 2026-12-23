import {
  compterMots,
  htmlAEnregistrer,
  nettoyerCollage,
  nettoyerHtml,
  texteEnHtml,
} from '../html-description';

const IMAGE = 'http://api.test/api/v1/events/images/ab-12/1600.webp';

describe('nettoyerHtml', () => {
  test('garde la mise en forme autorisée et l’alignement par classe', () => {
    const html =
      '<h2 class="ta-center">Titre</h2><p><strong>a</strong> <em>b</em> <u>c</u></p>' +
      `<figure><img src="${IMAGE}" alt="x"><figcaption>y</figcaption></figure>`;
    expect(nettoyerHtml(html)).toBe(html);
  });

  test('retire script, gestionnaires, styles et classes inconnues', () => {
    expect(
      nettoyerHtml(
        '<p class="rouge ta-right" style="color:red" onclick="x()">a<script>x()</script></p><iframe></iframe>',
      ),
    ).toBe('<p class="ta-right">a</p>');
  });

  test('refuse les liens et images hors liste', () => {
    expect(
      nettoyerHtml(
        '<p><a href="javascript:x()">a</a><a href="/interne">b</a><a href="mailto:a@b.sn">c</a></p>' +
          '<figure><img src="https://ailleurs.test/a.jpg"><figcaption>z</figcaption></figure><img src="data:image/png;base64,AA">',
      ),
    ).toBe('<p>ab<a href="mailto:a@b.sn">c</a></p>');
  });
});

describe('nettoyerCollage', () => {
  test('Word : listes, gras, commentaires et balises Office', () => {
    const word = `<html><head><style>p{}</style></head><body><!--[if gte mso 9]><xml>x</xml><![endif]-->
<p class=MsoNormal align=center style="text-align:center"><b>Journée</b><o:p></o:p></p>
<p class=MsoNormal><o:p>&nbsp;</o:p></p>
<p class=MsoListParagraphCxSpFirst style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">·<span>&nbsp;</span></span>Un</p>
<p class=MsoListParagraphCxSpLast style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">·</span>Deux</p>
<p class=MsoListParagraph style="mso-list:l1 level1 lfo2"><span style="mso-list:Ignore">1.</span>Trois</p></body></html>`;
    expect(nettoyerCollage(word).replace(/\n/g, '')).toBe(
      '<p class="ta-center"><strong>Journée</strong></p><ul><li>Un</li><li>Deux</li></ul><ol><li>Trois</li></ol>',
    );
  });

  test('Google Docs : gras en style, enveloppe neutre', () => {
    expect(
      nettoyerCollage(
        '<b style="font-weight:normal"><h1>T</h1><p><span style="font-weight:700;font-style:italic">a</span><span style="text-decoration:underline">b</span></p></b>',
      ),
    ).toBe('<h2>T</h2><p><em><strong>a</strong></em><u>b</u></p>');
  });

  test('un tableau devient des lignes de texte', () => {
    expect(
      nettoyerCollage(
        '<table><tbody><tr><td>8 h</td><td>Accueil</td></tr></tbody></table>',
      ),
    ).toBe('<p>8 h | Accueil</p>');
  });
});

test('un éditeur vide s’enregistre comme une chaîne vide', () => {
  expect(htmlAEnregistrer('<p></p>')).toBe('');
  expect(htmlAEnregistrer(`<img src="${IMAGE}" alt="">`)).toContain('<img');
});

test('compte les mots entre deux paragraphes collés', () => {
  expect(compterMots('<p>Un deux.</p><p>Trois</p>')).toBe(3);
});

test('l’ancienne description en texte brut est échappée', () => {
  expect(texteEnHtml('a < b\n\nc')).toBe('<p>a &lt; b</p><p>c</p>');
});
