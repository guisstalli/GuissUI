'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';

import { estMasque } from '../utils/ecriture';

export type Courbe = { libelle: string; couleur: string; valeurs: number[] };

/** Une valeur masquée coupe la courbe : elle ne descend pas à zéro. */
export function CourbeExamens({
  courbes,
  libelles,
  plancher,
}: {
  courbes: Courbe[];
  libelles: string[];
  plancher: number;
}) {
  const points = libelles.map((libelle, i) => ({
    libelle,
    ...Object.fromEntries(
      courbes.map(({ libelle: nom, valeurs }) => [
        nom,
        estMasque(valeurs[i], plancher) ? null : valeurs[i],
      ]),
    ),
  }));
  const texte = { fontSize: 11, fill: 'var(--muted-foreground)' };
  return (
    <div
      role="img"
      aria-label="Examens par période et par public. Les valeurs sont écrites sur le dessin et dans « Voir en tableau »."
      className="h-56 w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={points}
          margin={{ top: 20, right: 28, left: -16, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--border)"
          />
          <XAxis dataKey="libelle" tick={texte} padding={{ left: 16 }} />
          <YAxis allowDecimals={false} tick={texte} />
          {courbes.map(({ libelle, couleur }) => (
            <Line
              key={libelle}
              dataKey={libelle}
              stroke={couleur}
              strokeWidth={2}
              dot={{ r: 4, fill: couleur, strokeWidth: 0 }}
              isAnimationActive={false}
              label={{
                position: 'top',
                fontSize: 11,
                fill: 'var(--foreground)',
              }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
