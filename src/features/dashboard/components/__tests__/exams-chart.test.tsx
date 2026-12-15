import { describe, expect, test } from 'vitest';

import { rtlRender, screen } from '@/testing/test-utils';

import { ExamsChart, phraseDeLecture } from '../exams-chart';

const SEMAINE = [
  { date: '2026-05-05', total: 10 },
  { date: '2026-05-06', total: 14 },
  { date: '2026-05-07', total: 8 },
];

describe('phraseDeLecture', () => {
  test('accorde le singulier quand il y a un seul examen', () => {
    expect(phraseDeLecture([{ date: '2026-05-05', total: 1 }])).toMatch(
      /^1 examen sur 7 jours/,
    );
  });

  test('donne le total et le jour le plus chargé', () => {
    expect(phraseDeLecture(SEMAINE)).toBe(
      '32 examens sur 7 jours ; le plus chargé : mercredi (14).',
    );
  });

  test('dit qu’il n’y a aucun examen plutôt que de citer un pic à zéro', () => {
    expect(phraseDeLecture([{ date: '2026-05-05', total: 0 }])).toBe(
      'Aucun examen sur ces 7 jours.',
    );
  });
});

describe('ExamsChart', () => {
  test('propose les valeurs en tableau, accessibles sans le graphique', () => {
    rtlRender(<ExamsChart data={SEMAINE} />);

    expect(
      screen.getByRole('heading', { name: 'Examens des 7 derniers jours' }),
    ).toBeVisible();
    expect(screen.getByText('Voir en tableau')).toBeInTheDocument();
    expect(screen.getByText(/32 examens sur 7 jours/)).toBeVisible();
  });

  test('annonce l’absence de données', () => {
    rtlRender(<ExamsChart data={[]} />);

    expect(screen.getByText('Aucune donnée.')).toBeVisible();
  });
});
