import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { AnalyticsSymptomsFull, CohortCriterion } from '../../types/types';

import { DrilldownHint } from './drilldown-hint';
import { PetitEffectif, Pourcentage } from './pourcentage';

const SYMPTOM_LABELS: Record<string, string> = {
  BAV: 'BAV',
  DOULEUR: 'Douleur',
  ROUGEUR: 'Rougeur',
  LARMOIEMENT: 'Larmoiement',
  DIPLOPIE: 'Diplopie',
  STRABISME: 'Strabisme',
  SECRETIONS: 'Sécrétions',
  PRURIT_OCULAIRE: 'Prurit',
  NYSTAGMUS: 'Nystagmus',
  PTOSIS: 'Ptosis',
  AUTRES: 'Autres',
  AUCUN: 'Aucun',
};

// Codes de symptôme filtrables côté backend (exclut AUCUN)
const FILTERABLE_SYMPTOMS = new Set([
  'BAV',
  'ROUGEUR',
  'DOULEUR',
  'DIPLOPIE',
  'STRABISME',
  'NYSTAGMUS',
  'PTOSIS',
  'PURIT_OCULAIRE',
  'LARMOIEMENT',
  'SECRETIONS',
  'AUTRES',
]);

type SymptomsFullChartProps = {
  data: AnalyticsSymptomsFull;
  onSegmentClick?: (criterion: CohortCriterion) => void;
};

type RepartitionDetailProps = {
  sampleSize: number;
  minSample?: number;
  lignes: { label: string; val: number | null }[];
};

const RepartitionDetail = ({
  sampleSize,
  minSample,
  lignes,
}: RepartitionDetailProps) => (
  <div className="space-y-2 text-sm">
    {lignes.every(({ val }) => val == null) ? (
      <PetitEffectif minSample={minSample} />
    ) : (
      lignes.map(({ label, val }) => (
        <div key={label} className="flex justify-between">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-medium">
            <Pourcentage valeur={val} minSample={minSample} />
          </span>
        </div>
      ))
    )}
    <p className="text-xs text-muted-foreground">n = {sampleSize}</p>
  </div>
);

export const SymptomsFullChart = ({
  data,
  onSegmentClick,
}: SymptomsFullChartProps) => {
  if (!data || data.sample_size === 0) {
    return (
      <Card className="col-span-full">
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Distribution complète des symptômes
          </CardTitle>
        </CardHeader>
        <CardContent className="flex h-[120px] items-center justify-center">
          <p className="text-sm text-muted-foreground">Aucune donnée.</p>
        </CardContent>
      </Card>
    );
  }

  const chartData = data.symptom_distribution.map((d) => ({
    name: SYMPTOM_LABELS[d.symptom] ?? d.symptom,
    count: d.count,
    pct: d.pct,
    code: d.symptom,
    label: SYMPTOM_LABELS[d.symptom] ?? d.symptom,
  }));

  const handleBarClick = (entry: {
    payload?: { code?: string; label?: string };
  }) => {
    const code = entry?.payload?.code;
    if (onSegmentClick && code && FILTERABLE_SYMPTOMS.has(code)) {
      onSegmentClick({
        type: 'symptom',
        value: code,
        label: `Symptôme : ${entry.payload?.label ?? code}`,
      });
    }
  };

  return (
    <Card className="col-span-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-sm font-medium">
              Distribution complète des symptômes (12 symptômes)
            </CardTitle>
            {onSegmentClick && (
              <DrilldownHint label="Cliquez sur une barre pour explorer" />
            )}
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Échantillon</div>
            <div className="text-sm font-bold">{data.sample_size} examens</div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="grid divide-y border-t md:grid-cols-2 md:divide-x md:divide-y-0">
          <div className="p-6">
            <h4 className="mb-4 text-xs font-semibold uppercase text-muted-foreground">
              Fréquence par symptôme
            </h4>
            <div className="h-[280px] w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 0, right: 40, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" fontSize={11} allowDecimals={false} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      fontSize={11}
                      width={90}
                    />
                    <Tooltip
                      formatter={(value: any, _: any, props: any) => [
                        `${value} cas (${props?.payload?.pct?.toFixed(1)}%)`,
                      ]}
                      contentStyle={{ borderRadius: '8px' }}
                    />
                    <Bar
                      dataKey="count"
                      name="Cas"
                      fill="#3b82f6"
                      radius={[0, 4, 4, 0]}
                      barSize={16}
                      onClick={onSegmentClick ? handleBarClick : undefined}
                      cursor={onSegmentClick ? 'pointer' : undefined}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground">Aucun symptôme.</p>
              )}
            </div>
          </div>

          <div className="space-y-4 p-6">
            <div>
              <h4 className="mb-3 text-xs font-semibold uppercase text-muted-foreground">
                Diplopie
              </h4>
              {data.diplopie_detail.sample_size > 0 ? (
                <RepartitionDetail
                  sampleSize={data.diplopie_detail.sample_size}
                  minSample={data.diplopie_detail.min_sample}
                  lignes={[
                    {
                      label: 'Monoculaire',
                      val: data.diplopie_detail.monoculaire_pct,
                    },
                    {
                      label: 'Binoculaire',
                      val: data.diplopie_detail.binoculaire_pct,
                    },
                  ]}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucune diplopie.
                </p>
              )}
            </div>

            <div>
              <h4 className="mb-3 text-xs font-semibold uppercase text-muted-foreground">
                Strabisme
              </h4>
              {data.strabisme_detail.sample_size > 0 ? (
                <RepartitionDetail
                  sampleSize={data.strabisme_detail.sample_size}
                  minSample={data.strabisme_detail.min_sample}
                  lignes={[
                    {
                      label: 'Convergent',
                      val: data.strabisme_detail.convergent_pct,
                    },
                    {
                      label: 'Divergent',
                      val: data.strabisme_detail.divergent_pct,
                    },
                    { label: 'OD', val: data.strabisme_detail.od_pct },
                    { label: 'OG', val: data.strabisme_detail.og_pct },
                    { label: 'ODG', val: data.strabisme_detail.odg_pct },
                  ]}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucun strabisme.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between border-t pt-3">
              <span className="text-sm text-muted-foreground">
                Sans symptôme
              </span>
              <span className="text-lg font-bold">
                <Pourcentage
                  valeur={data.no_symptom_pct}
                  minSample={data.min_sample}
                />
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
