'use client';

import { Flag } from 'lucide-react';

import { Button } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';

import type { RegleQualite } from '../types/types';

import { BadgeGravite, libelleGravite } from './gravite';

const COULEUR = {
  critique: 'border-danger bg-danger-subtle',
  majeure: 'border-warning bg-warning-subtle',
  mineure: 'border-border bg-card',
} as const;

interface ACorrigerProps {
  regles: RegleQualite[];
  /** Absent : la personne corrige elle-même, elle n'a personne à prévenir. */
  onSignaler?: (code: string) => void;
}

/** Une tuile par règle de saisie, puis toutes les règles sous un clic. */
export function ACorriger({ regles, onSignaler }: ACorrigerProps) {
  const examens = regles.filter(({ famille }) => famille === 'examens');
  const total = examens.reduce((somme, { nombre }) => somme + nombre, 0);

  return (
    <div className="space-y-4">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {examens.map(({ code, libelle, gravite, explication, nombre }) => (
          <li
            key={code}
            className={cn(
              'flex flex-col gap-1.5 rounded-xl border p-4',
              nombre > 0 ? COULEUR[gravite] : 'border-border bg-card',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-3xl font-bold tabular-nums leading-9">
                {nombre}
              </span>
              <BadgeGravite gravite={gravite} />
            </div>
            <h3 className="text-sm font-medium">{libelle}</h3>
            {nombre > 0 && (
              <>
                <p className="text-xs text-text-secondary">{explication}</p>
                {onSignaler && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-auto w-fit"
                    aria-label={`Signaler à… : ${libelle}`}
                    onClick={() => onSignaler(code)}
                  >
                    <Flag className="size-3.5" aria-hidden="true" />
                    Signaler à…
                  </Button>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted-foreground">
        {total} signalement{total > 1 ? 's' : ''} · 30 derniers jours · un
        examen peut avoir plusieurs anomalies
      </p>
      <details className="text-[13px]">
        <summary className="w-fit cursor-pointer rounded text-text-secondary hover:text-foreground">
          Toutes les règles ({regles.length})
        </summary>
        <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {regles.map(({ code, famille, libelle, gravite, nombre }) => (
            <li key={code} className="flex justify-between gap-3">
              <span>
                {libelle}{' '}
                <span className="text-muted-foreground">
                  · {libelleGravite(gravite).toLowerCase()}
                  {/* Les règles de dossier ne dépendent pas de la période. */}
                  {famille === 'dossiers' && ' · toute la base'}
                </span>
              </span>
              <span className="tabular-nums">{nombre}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
