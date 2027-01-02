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

describe('jetons de la charte v13', () => {
  const clair = jetons(bloc(':root'));

  test('le thème clair reprend les valeurs d avant le style Registre', () => {
    expect(clair['background']).toBe('#f8fafc');
    expect(clair['primary']).toBe('#0369a1');
    expect(clair['radius']).toBe('0.5rem');
    expect(clair['sidebar']).toBe('#ffffff');
  });

  test('le primaire clair a 4,5:1 avec du blanc, au repos et au survol', () => {
    for (const nom of ['primary', 'primary-hover']) {
      expect(
        contraste(clair[nom], clair['primary-foreground']),
      ).toBeGreaterThanOrEqual(4.5);
    }
    expect(
      contraste(clair['ring'], clair['background']),
    ).toBeGreaterThanOrEqual(4.5);
  });

  test('le contour des champs se voit sur une carte (3:1)', () => {
    expect(clair['input']).toBe('var(--border-field)');
    expect(
      contraste(clair['border-field'], clair['card']),
    ).toBeGreaterThanOrEqual(3);
  });

  test('plus aucun jeton Registre', () => {
    for (const nom of ['papier', 'encre', 'vert-dossier', 'vert-nuit']) {
      expect(clair[nom]).toBeUndefined();
    }
  });

  test('les états ont les valeurs foncées de la maquette', () => {
    expect(clair['success']).toBe('#15803d');
    expect(clair['warning']).toBe('#92400e');
    expect(clair['danger']).toBe('#b91c1c');
    expect(clair['info']).toBe('#0369a1');
  });

  describe.each([
    ['clair', ':root'],
    ['sombre', '.dark:not(.soleil)'],
  ])('thème %s', (_, selecteur) => {
    const theme = jetons(bloc(selecteur));

    test.each([
      'success',
      'warning',
      'danger',
      'info',
      'adulte',
      'enfant',
      'conducteur',
    ])('%s a 4,5:1 sur son fond pâle et sur une carte', (nom) => {
      expect(
        contraste(theme[nom], theme[`${nom}-subtle`]),
      ).toBeGreaterThanOrEqual(4.5);
      expect(contraste(theme[nom], theme['card'])).toBeGreaterThanOrEqual(4.5);
    });
  });

  test('chaque type d examen garde sa couleur de graphique', () => {
    expect(clair['serie-adulte']).toBe('#3b82f6');
    expect(clair['serie-enfant']).toBe('#10b981');
    expect(clair['serie-conducteur']).toBe('#8b5cf6');
  });
});

describe('thème sombre en charte v13', () => {
  test('le contour des champs se voit sur une carte (3:1)', () => {
    const sombre = jetons(bloc('.dark:not(.soleil)'));
    expect(
      contraste(sombre['border-field'], sombre['card']),
    ).toBeGreaterThanOrEqual(3);
  });

  test('un seul bloc sombre : aucun jeton oklch hérité ne vient écraser la charte', () => {
    expect(css.match(/\n\.dark:not\(\.soleil\) \{/g)).toHaveLength(1);
    expect(css).not.toContain('ADMIN DESIGN TOKENS - DARK MODE');
    const sombre = jetons(bloc('.dark:not(.soleil)'));
    expect(sombre['primary']).toBe('#38bdf8');
    expect(Object.values(sombre).some((v) => v.startsWith('oklch'))).toBe(
      false,
    );
  });
});

describe('mode plein soleil en charte v13', () => {
  const soleil = jetons(bloc('html.soleil'));

  test('fond blanc, texte noir', () => {
    expect(soleil['background']).toBe('#ffffff');
    expect(soleil['foreground']).toBe('#000000');
  });

  test('gris, filets et bouton de la maquette', () => {
    expect(soleil['muted-foreground']).toBe('#1e293b');
    expect(soleil['border']).toBe('#64748b');
    expect(soleil['border-field']).toBe('#0f172a');
    expect(soleil['primary']).toBe('#075985');
  });

  test('agrandit les boutons, pas les cases, interrupteurs et boutons radio', () => {
    expect(css).toContain(
      "button:not([role='checkbox'], [role='switch'], [data-slot='radio-group-item'])",
    );
  });

  test('le bouton primaire a 4,5:1 (texte blanc sur fond)', () => {
    expect(
      contraste(soleil['primary'], soleil['primary-foreground']),
    ).toBeGreaterThanOrEqual(4.5);
  });

  test('le gris de texte a 4,5:1 sur le fond blanc', () => {
    expect(
      contraste(soleil['muted-foreground'], soleil['background']),
    ).toBeGreaterThanOrEqual(4.5);
  });

  test('les jetons sombres sont ignorés dès que le plein soleil est actif', () => {
    expect(css).not.toMatch(/\n\.dark \{/);
    expect(css.match(/\n\.dark:not\(\.soleil\) \{/g)).not.toBeNull();
  });

  test('impose le schéma clair, que next-themes écrit en ligne', () => {
    expect(bloc('html.soleil')).toContain('color-scheme: light !important');
  });

  test('la variante dark: de Tailwind suit la même priorité', () => {
    const config = readFileSync(
      join(__dirname, '../../../tailwind.config.cjs'),
      'utf8',
    );
    expect(config).toContain('.dark:not(.soleil)');
  });
});

describe('adaptation à l’appareil', () => {
  test('au doigt, les cibles passent à 44 px sans activer le plein soleil', () => {
    const debut = css.indexOf('@media (pointer: coarse)');
    expect(debut).toBeGreaterThan(-1);
    const regle = css.slice(debut, css.indexOf('\n  }\n', debut));
    expect(regle).toContain('.cible,');
    expect(regle).toContain('min-height: 44px');
  });

  test('moins de mouvement : animations et transitions CSS coupées partout', () => {
    const debut = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(debut).toBeGreaterThan(-1);
    const regle = css.slice(debut, css.indexOf('\n}\n', debut));
    expect(regle).toContain('animation-duration: 1ms !important');
    expect(regle).toContain('transition-duration: 1ms !important');
  });
});
