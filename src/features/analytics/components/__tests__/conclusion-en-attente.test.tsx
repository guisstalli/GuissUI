/**
 * D41 : les verdicts ne comptent que les conclusions validées ; le nombre de conclusions en attente s'affiche à côté.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { AnalyticsOverviewSchema } from '../../types/schemas';
import { ConclusionDonutChart } from '../charts/conclusion-donut-chart';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div>{children}</div>
    ),
  };
});

describe('verdicts cliniques et conclusions en attente', () => {
  test('affiche le nombre de conclusions en attente à côté du graphique', () => {
    render(
      <ConclusionDonutChart
        data={{ compatible: 8, incompatible: 2 }}
        enAttenteValidation={3}
      />,
    );
    expect(
      screen.getByText(/3 conclusions en attente de validation/),
    ).toBeInTheDocument();
  });

  test('sans verdict validé, le compteur reste affiché', () => {
    render(<ConclusionDonutChart data={{}} enAttenteValidation={1} />);
    expect(
      screen.getByText(/1 conclusion en attente de validation/),
    ).toBeInTheDocument();
  });

  test('champ absent (ancienne réponse) : rien n’est affiché', () => {
    render(<ConclusionDonutChart data={{ compatible: 1 }} />);
    expect(
      screen.queryByText(/en attente de validation/),
    ).not.toBeInTheDocument();
  });

  test('le schéma accepte la réponse avec ou sans le compteur', () => {
    const base = {
      examens_total: 1,
      age_mean: null,
      sex_distribution: {},
    };
    const avec = AnalyticsOverviewSchema.shape.population.safeParse({
      ...base,
      patients_total: 1,
      en_attente_validation: 4,
    });
    const sans = AnalyticsOverviewSchema.shape.population.safeParse({
      ...base,
      patients_total: 1,
    });
    expect(avec.success && avec.data.en_attente_validation).toBe(4);
    expect(sans.success).toBe(true);
  });
});
