'use client';

import { ClipboardCheck } from 'lucide-react';
import Link from 'next/link';

import { Card, CardContent } from '@/components/ui/card';
import { paths } from '@/config/paths';

import { useARelireComptes } from '../api/get-a-relire-comptes';
import { LIBELLES_MOTIF, MOTIFS } from '../types/schemas';

/**
 * Compteur « à relire » du tableau de bord.
 *
 * N'affiche rien tant que le serveur n'a pas répondu, et rien non plus si la
 * vue d'ensemble est refusée : un compteur à 0 inventé par un échec
 * rassurerait à tort le médecin.
 */
export function CompteurARelire({ enabled = true }: { enabled?: boolean }) {
  const { data } = useARelireComptes({ enabled });
  if (!data) return null;

  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-4 p-4">
        <div className="bg-primary/10 flex size-10 items-center justify-center rounded-lg">
          <ClipboardCheck className="size-5 text-primary" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <Link
            href={paths.aRelire.getHref()}
            className="text-sm font-medium hover:underline"
          >
            Examens à relire
          </Link>
          <p className="text-xs text-muted-foreground">
            Mesures sans conclusion, signalements, drapeaux rouges non ouverts.
          </p>
        </div>
        {/* aria-label sur un <span> sans rôle est ignoré par les lecteurs
            d'écran : le libellé passe en texte masqué visuellement. */}
        <p className="text-3xl font-semibold tabular-nums">
          {data.total}
          <span className="sr-only"> examens à relire</span>
        </p>
        <ul className="flex w-full flex-wrap gap-2 text-xs">
          {MOTIFS.map((motif) => (
            <li key={motif}>
              <Link
                href={paths.aRelire.getHref(motif)}
                className="inline-block rounded-md border px-2 py-1 hover:bg-accent"
              >
                {data.libelles?.[motif] ?? LIBELLES_MOTIF[motif]}
                <span className="ml-1.5 tabular-nums text-muted-foreground">
                  {data.par_motif[motif] ?? 0}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
