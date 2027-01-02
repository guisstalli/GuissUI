'use client';

import { Badge } from '@/components/ui/badge/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';

import { useQualite } from '../api/get-qualite';
import { jourLocal, type RegleQualite } from '../types/types';

import { EchecChargement } from './echec-chargement';

/** Les 30 derniers jours, aujourd'hui compris. */
export const trenteJours = () => ({
  dateDebut: jourLocal(-29),
  dateFin: jourLocal(),
});

const FAMILLES: [libelle: string, motif: RegExp][] = [
  ['Doublons', /^doublons/],
  ['Sites manquants', /sans_site/],
  [
    'Examens vides ou inachevés',
    /coquilles|technique_sans|clinique_sans|jamais_finalises/,
  ],
  ['Conclusion', /sans_conclusion/],
  ['Réfraction (signe du cylindre)', /cylindre/],
  ['Rafales de saisie', /rafale/],
];
const AUTRES = 'Autres';

const parFamille = (regles: RegleQualite[]) => {
  const totaux = new Map<string, number>();
  for (const { code, famille, nombre } of regles) {
    if (famille !== 'examens') continue;
    const nom = FAMILLES.find(([, motif]) => motif.test(code))?.[0] ?? AUTRES;
    totaux.set(nom, (totaux.get(nom) ?? 0) + nombre);
  }
  return totaux;
};

function Evolution({ avant, apres }: { avant: number; apres: number }) {
  if (avant === apres) return <Badge variant="neutre">Stable</Badge>;
  return apres < avant ? (
    <Badge variant="succes">En baisse</Badge>
  ) : (
    <Badge variant="alerte">En hausse</Badge>
  );
}

/** Anomalies par famille, 30 jours contre les 30 précédents. */
export function RapportQualite({ plancher }: { plancher: number }) {
  const recentes = useQualite(trenteJours());
  const precedentes = useQualite({
    dateDebut: jourLocal(-59),
    dateFin: jourLocal(-30),
  });
  if (recentes.isPending || precedentes.isPending) {
    return <Skeleton className="h-72 rounded-xl" />;
  }
  if (!recentes.data || !precedentes.data) {
    return (
      <EchecChargement
        quoi="Le rapport n'a pas pu être chargé."
        onReessayer={() =>
          Promise.all([recentes.refetch(), precedentes.refetch()])
        }
      />
    );
  }

  const apres = parFamille(recentes.data);
  const avant = parFamille(precedentes.data);
  const familles = [...FAMILLES.map(([libelle]) => libelle), AUTRES].filter(
    (nom) => apres.has(nom) || avant.has(nom),
  );
  const ecrire = (n = 0) => (n > 0 && n < plancher ? `< ${plancher}` : n);
  const total = [...apres.values()].reduce((somme, n) => somme + n, 0);

  return (
    <section
      aria-labelledby="anomalies-par-famille"
      className="rounded-xl border border-border bg-card p-5 shadow-sm"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 id="anomalies-par-famille" className="text-sm font-semibold">
            Anomalies par famille
          </h2>
          <p className="text-xs text-muted-foreground">
            30 derniers jours, comparés aux 30 précédents
          </p>
        </div>
        <p className="text-right text-xs text-muted-foreground">
          Signalements{' '}
          <strong className="block text-lg font-bold tabular-nums leading-6 text-foreground">
            {total}
          </strong>
        </p>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Famille</TableHead>
              <TableHead className="text-right">30 derniers jours</TableHead>
              <TableHead className="text-right">30 précédents</TableHead>
              <TableHead className="text-right">Évolution</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {familles.map((nom) => (
              <TableRow key={nom}>
                <TableCell>{nom}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {ecrire(apres.get(nom))}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {ecrire(avant.get(nom))}
                </TableCell>
                <TableCell className="text-right">
                  <Evolution
                    avant={avant.get(nom) ?? 0}
                    apres={apres.get(nom) ?? 0}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
