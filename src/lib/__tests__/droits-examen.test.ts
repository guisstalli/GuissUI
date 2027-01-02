import { describe, expect, test } from 'vitest';

import { lienExamen } from '../droits-examen';

describe('lienExamen', () => {
  const examen = { id: 7, estAdulte: true };

  test("un examen terminé s'ouvre sur sa conclusion pour qui la rédige", () => {
    expect(lienExamen({ ...examen, termine: true }, true)).toBe(
      '/exams/adult/7?section=conclusion',
    );
  });

  test('sans ce droit, ou sans examen terminé, il s’ouvre au début', () => {
    expect(lienExamen({ ...examen, termine: true }, false)).toBe(
      '/exams/adult/7',
    );
    expect(lienExamen({ ...examen, termine: false }, true)).toBe(
      '/exams/adult/7',
    );
    expect(
      lienExamen({ id: 8, estAdulte: false, termine: undefined }, true),
    ).toBe('/exams/child/8');
  });
});
