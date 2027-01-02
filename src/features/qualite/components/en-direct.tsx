'use client';

import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { Skeleton } from '@/components/ui/skeleton';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';

import { useJour } from '../api/get-jour';
import type { Gravite } from '../types/types';

import { EchecChargement } from './echec-chargement';
import { BadgeGravite } from './gravite';

// Règles évaluées à l'enregistrement d'un examen ; l'API n'en rend que le code.
const REGLES: Record<string, [libelle: string, gravite: Gravite]> = {
  zero_impossible: ['Un zéro saisi pour « non mesuré »', 'majeure'],
  hors_bornes: ['Valeur hors des bornes admises', 'majeure'],
  tension_a_confirmer: ['Tension élevée à confirmer', 'mineure'],
  tension_od_egale_og: ['Tension identique aux deux yeux', 'mineure'],
  sans_site: ['Examen sans site', 'majeure'],
  finalise_sans_conclusion: ['Examen terminé sans conclusion', 'critique'],
  doublon_du_jour: [
    "Un autre examen existe déjà pour ce patient aujourd'hui",
    'critique',
  ],
  examen_avant_naissance: [
    "Examen daté d'avant la naissance du patient",
    'critique',
  ],
};

export function EnDirect({
  nomDuSite,
}: {
  nomDuSite: (id: number | null) => string;
}) {
  const jour = useJour();
  if (jour.isPending) return <Skeleton className="h-72 rounded-xl" />;
  if (!jour.data) {
    return (
      <EchecChargement
        quoi="Les examens du jour n'ont pas pu être chargés."
        onReessayer={jour.refetch}
      />
    );
  }

  const sites = jour.data;
  const somme = (cle: 'examens' | 'finalises') =>
    sites.reduce((total, site) => total + site[cle], 0);
  const alertes = sites.flatMap(({ site_id, constats }) =>
    Object.entries(constats).map(([code, nombre]) => ({
      code,
      site_id,
      nombre,
      libelle: REGLES[code]?.[0] ?? code,
      gravite: REGLES[code]?.[1] ?? ('mineure' as const),
    })),
  );

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <section
        aria-labelledby="jour-par-site"
        className="min-w-0 rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        <h2 id="jour-par-site" className="text-sm font-semibold">
          Aujourd&apos;hui, par site
        </h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Mis à jour chaque minute
        </p>
        {sites.length === 0 ? (
          <EtatVide>Aucun examen aujourd&apos;hui.</EtatVide>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Site</TableHead>
                  <TableHead className="text-right">Examens</TableHead>
                  <TableHead className="text-right">Terminés</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sites.map(({ site_id, examens, finalises }) => (
                  <TableRow key={site_id ?? 'sans'}>
                    <TableCell>{nomDuSite(site_id)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {examens}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {finalises}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="font-semibold">
                  <TableCell>Tous sites</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {somme('examens')}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {somme('finalises')}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section
        aria-labelledby="alertes-du-jour"
        className="min-w-0 rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        <h2 id="alertes-du-jour" className="mb-3 text-sm font-semibold">
          Alertes du jour
        </h2>
        {alertes.length === 0 ? (
          <EtatVide>Aucune alerte aujourd&apos;hui.</EtatVide>
        ) : (
          <ul className="divide-y divide-border">
            {alertes.map(({ code, site_id, nombre, libelle, gravite }) => (
              <li
                key={`${code}-${site_id}`}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <span>
                  <span className="font-medium">{libelle}</span>{' '}
                  <span className="block text-xs text-muted-foreground">
                    {nomDuSite(site_id)} · {nombre} examen
                    {nombre > 1 ? 's' : ''}
                  </span>
                </span>
                <BadgeGravite gravite={gravite} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
