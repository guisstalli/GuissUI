import { renderHook, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';

import { server } from '@/testing/mocks/server';
import { rtlRender, screen } from '@/testing/test-utils';

import { getAnalyticsVisualAcuity } from '../../api/get-analytics-visual-acuity';
import { useUniteAcuite } from '../../hooks/use-unite-acuite';
import type { AnalyticsVisualAcuity } from '../../types/types';
import { VisualAcuityBarChart } from '../charts/visual-acuity-bar-chart';

const replace = vi.fn();
let requete = '';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => '/analytics',
  useSearchParams: () => new URLSearchParams(requete),
}));

const acuite = (
  unite: 'patient' | 'examen',
  n: number,
): AnalyticsVisualAcuity => ({
  filters: {},
  unite,
  kpis: {
    av_mean: 8,
    pct_av_less_than_10: 40,
    pct_av_less_than_5: 10,
    pct_av_less_than_3: 5,
    count_av_less_than_10: 4,
    count_av_less_than_5: 1,
    count_av_less_than_3: 1,
    sample_size: n,
    patients_count: 120,
  },
});

describe('C20 — unité de comptage (décision 38)', () => {
  test('par défaut « Par patient » est coché et la carte parle de patients', () => {
    rtlRender(
      <VisualAcuityBarChart
        data={acuite('patient', 120)}
        unite="patient"
        onUniteChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Par patient' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Par examen' })).not.toBeChecked();
    expect(screen.getByText(/120 patients/)).toBeInTheDocument();
    expect(
      screen.getByText('Meilleur œil, dernier examen de chaque patient'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/examens/)).not.toBeInTheDocument();
  });

  test('en mode examen, la carte compte des examens', () => {
    rtlRender(
      <VisualAcuityBarChart
        data={acuite('examen', 300)}
        unite="examen"
        onUniteChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Par examen' })).toBeChecked();
    expect(screen.getByText(/300 examens/)).toBeInTheDocument();
  });

  test('choisir « Par examen » prévient le parent', async () => {
    const onUniteChange = vi.fn();
    rtlRender(
      <VisualAcuityBarChart
        data={acuite('patient', 120)}
        unite="patient"
        onUniteChange={onUniteChange}
      />,
    );
    await userEvent.click(screen.getByRole('radio', { name: 'Par examen' }));
    expect(onUniteChange).toHaveBeenCalledWith('examen');
  });

  test('sans onUniteChange, aucun sélecteur', () => {
    rtlRender(<VisualAcuityBarChart data={acuite('patient', 120)} />);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  test("l'état est dans l'URL : défaut patient, ?unite=examen, retour au défaut", () => {
    requete = '';
    const { result, rerender } = renderHook(() => useUniteAcuite());
    expect(result.current[0]).toBe('patient');

    result.current[1]('examen');
    expect(replace).toHaveBeenLastCalledWith('/analytics?unite=examen', {
      scroll: false,
    });

    requete = 'unite=examen&site_id=2';
    rerender();
    expect(result.current[0]).toBe('examen');
    result.current[1]('patient');
    expect(replace).toHaveBeenLastCalledWith('/analytics?site_id=2', {
      scroll: false,
    });
  });

  test("l'API reçoit le paramètre unite (patient par défaut)", async () => {
    const vus: (string | null)[] = [];
    server.use(
      http.get('*/analytics/visual-acuity/', ({ request }) => {
        vus.push(new URL(request.url).searchParams.get('unite'));
        return HttpResponse.json(acuite('patient', 1));
      }),
    );
    await getAnalyticsVisualAcuity({});
    await getAnalyticsVisualAcuity({}, 'examen');
    await waitFor(() => expect(vus).toEqual(['patient', 'examen']));
  });
});
