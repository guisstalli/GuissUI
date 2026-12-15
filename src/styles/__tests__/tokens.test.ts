import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(__dirname, '../globals.css'), 'utf8');

function bloc(selecteur: string): string {
  const debut = css.indexOf(`\n${selecteur} {`);
  const fin = css.indexOf('\n}', debut);
  return css.slice(debut, fin);
}

function jetons(source: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of source.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    out[m[1]] = m[2].trim();
  }
  return out;
}

function resoudre(t: Record<string, string>, nom: string): string {
  const v = t[nom];
  const m = /^var\(--([\w-]+)\)$/.exec(v);
  return m ? resoudre(t, m[1]) : v;
}

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function contraste(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// Le plein soleil l'emporte sur le sombre : les jetons sombres sont sous .dark:not(.soleil).
const SOMBRE = '.dark:not(.soleil)';

const JETONS_REGISTRE = [
  'info',
  'success',
  'warning',
  'danger',
  'sidebar-eyebrow',
  'sidebar-muted',
  'shadow-float',
];

describe('jetons Registre', () => {
  test.each(JETONS_REGISTRE)('le thème sombre définit --%s', (nom) => {
    expect(jetons(bloc(SOMBRE))[nom]).toBeDefined();
  });

  test.each(['', SOMBRE])(
    'sidebar-muted et sidebar-eyebrow ont 4,5:1 sur le menu (%s)',
    (theme) => {
      const clair = jetons(bloc(':root'));
      const t = theme ? { ...clair, ...jetons(bloc(theme)) } : clair;
      for (const nom of ['sidebar-muted', 'sidebar-eyebrow']) {
        expect(
          contraste(resoudre(t, nom), resoudre(t, 'sidebar')),
        ).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  test('le mode soleil ne baisse pas le contraste du menu', () => {
    // .soleil ne redéfinit aucun jeton du menu : le contraste clair s'applique.
    const soleil = jetons(bloc('.soleil'));
    expect(soleil['sidebar-muted']).toBeUndefined();
    expect(soleil['sidebar-eyebrow']).toBeUndefined();
  });
});
