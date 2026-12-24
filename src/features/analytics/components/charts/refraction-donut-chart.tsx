import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { AnalyticsRefraction } from '../../types/types';

import { PetitEffectif } from './pourcentage';
import { RefractionDetails } from './refraction-details';
import { UnitesEchantillon } from './unites-echantillon';

type RefractionDonutChartProps = {
  data: AnalyticsRefraction;
};

const COLORS = {
  Myope: '#3b82f6', // blue
  Hypermetrope: '#f59e0b', // amber
  Normal: '#10b981', // green
};

export const RefractionDonutChart = ({ data }: RefractionDonutChartProps) => {
  if (!data || !data.kpis || data.kpis.sample_size === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-sm font-medium">Réfraction</CardTitle>
        </CardHeader>
        <CardContent className="flex h-[250px] items-center justify-center p-6">
          <p className="text-sm text-muted-foreground">
            Aucune donnée de réfraction.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { kpis } = data;
  const estMasque = kpis.pct_normal == null;

  const chartData = [
    {
      name: 'Myope',
      value: kpis.pct_myope,
      count: kpis.myope_count,
      fill: COLORS.Myope,
    },
    {
      name: 'Hypermetrope',
      value: kpis.pct_hypermetrope,
      count: kpis.hypermetrope_count,
      fill: COLORS.Hypermetrope,
    },
    {
      name: 'Normal/Autre',
      value: kpis.pct_normal,
      count: kpis.normal_count,
      fill: COLORS.Normal,
    },
  ].filter((d) => d.value != null && d.value > 0);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-sm font-medium">
              Bilan Réfractif
            </CardTitle>
          </div>
          <UnitesEchantillon
            count={kpis.sample_size}
            patients={kpis.patients_count}
          />
        </div>
      </CardHeader>
      <CardContent>
        {estMasque ? (
          <div className="flex h-[250px] items-center justify-center">
            <PetitEffectif minSample={kpis.min_sample} />
          </div>
        ) : (
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, _name, item) => {
                    const count = (item?.payload as { count?: number })?.count;
                    return [
                      count != null
                        ? `${value} % (${count} sur ${kpis.sample_size} yeux)`
                        : `${value} %`,
                      'Proportion',
                    ];
                  }}
                  contentStyle={{ borderRadius: '8px' }}
                />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm">
          <span className="text-muted-foreground">Eq. Sphérique Moy.</span>
          <span className="text-lg font-bold">
            {kpis.eqs_mean != null
              ? `${kpis.eqs_mean > 0 ? '+' : ''}${kpis.eqs_mean.toFixed(2)} D`
              : 'N/A'}
          </span>
        </div>
        {kpis.eqs_mean_od !== undefined && <RefractionDetails data={data} />}
      </CardContent>
    </Card>
  );
};
