'use client';

import { Bar, BarChart, LabelList, ResponsiveContainer, XAxis } from 'recharts';

import type { ExamsLast7DaysItem } from '../types/schemas';

interface ExamsChartProps {
  data: ExamsLast7DaysItem[];
}

function libelleJour(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: '2-digit',
  });
}

/**
 * Une phrase qui dit ce que le graphique montre, calculée sur les mêmes
 * données : le lecteur n'a pas à déduire la tendance des colonnes.
 */
export function phraseDeLecture(data: ExamsLast7DaysItem[]): string {
  const total = data.reduce((somme, item) => somme + item.total, 0);
  if (total === 0) return 'Aucun examen sur ces 7 jours.';
  const pic = data.reduce((max, item) => (item.total > max.total ? item : max));
  const jour = new Date(`${pic.date}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'long',
  });
  return `${total} ${total > 1 ? 'examens' : 'examen'} sur 7 jours ; le plus chargé : ${jour} (${pic.total}).`;
}

/** Colonnes à l'encre verte, valeur écrite au-dessus, ligne de base seule. */
export function ExamsChart({ data }: ExamsChartProps) {
  if (!data || data.length === 0) {
    return (
      <section aria-labelledby="examens-7j" className="min-w-0">
        <h2
          id="examens-7j"
          className="font-serif text-lg font-semibold leading-6"
        >
          Examens des 7 derniers jours
        </h2>
        <p className="py-6 text-sm text-muted-foreground">Aucune donnée.</p>
      </section>
    );
  }

  const formatted = data.map((item) => ({
    ...item,
    label: libelleJour(item.date),
  }));
  const phrase = phraseDeLecture(data);

  return (
    <section
      aria-labelledby="examens-7j"
      className="flex min-w-0 flex-col gap-2.5"
    >
      <h2
        id="examens-7j"
        className="font-serif text-lg font-semibold leading-6"
      >
        Examens des 7 derniers jours
      </h2>
      <div
        className="h-48 w-full"
        role="img"
        aria-label={`Examens par jour sur 7 jours. ${phrase} Les valeurs sont écrites au-dessus de chaque colonne et dans « Voir en tableau ».`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={formatted}
            margin={{ top: 20, right: 4, left: 4, bottom: 0 }}
          >
            <XAxis
              dataKey="label"
              fontSize={11}
              tickMargin={6}
              tickLine={false}
              stroke="var(--filet-fort)"
              tick={{ fill: 'var(--encre-douce)' }}
            />
            <Bar
              dataKey="total"
              fill="var(--primary)"
              radius={[2, 2, 0, 0]}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="total"
                position="top"
                fontSize={13}
                fontWeight={600}
                fill="var(--encre)"
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="font-serif text-sm text-muted-foreground">{phrase}</p>
      <details className="text-sm">
        <summary className="cursor-pointer text-primary underline underline-offset-2">
          Voir en tableau
        </summary>
        <table className="mt-2 w-full max-w-xs tabular-nums">
          <thead>
            <tr className="border-b border-border text-left">
              <th scope="col" className="py-1 font-semibold">
                Jour
              </th>
              <th scope="col" className="py-1 text-right font-semibold">
                Examens
              </th>
            </tr>
          </thead>
          <tbody>
            {formatted.map((item) => (
              <tr key={item.date} className="border-b border-border">
                <td className="py-1">{item.label}</td>
                <td className="py-1 text-right">{item.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
