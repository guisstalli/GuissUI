'use client';

import { useState } from 'react';

import { AppShell as Shell } from '@/app/_shell';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { CAPABILITY } from '@/lib/capabilities';
import { aujourdhui, plusJours } from '@/utils/dates-fr';

import { Agenda } from './agenda';
import { Assistant } from './assistant';
import { Chiffres } from './chiffres';
import { Comptes } from './comptes';
import { EtatService } from './etat-service';
import { Messages } from './messages';
import { Qualite } from './qualite';
import { Taches } from './taches';

const JOUR_MS = 24 * 60 * 60 * 1000;

function Blocs({ compteLesEchecs }: { compteLesEchecs: boolean }) {
  // Figé à l'ouverture : une borne qui bouge relancerait chaque requête.
  const [ouverture] = useState(() => Date.now());
  const ilYA = (jours: number) =>
    new Date(ouverture - jours * JOUR_MS).toISOString();
  const jour = aujourdhui();

  return (
    <div className="flex flex-col gap-4">
      <EtatService />
      <Chiffres
        compteLesEchecs={compteLesEchecs}
        semaineAvant={{ du: ilYA(14), au: ilYA(7) }}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Agenda jour={jour} />
        <Comptes depuis={ilYA(7)} />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Taches depuis={ilYA(7)} />
        <Messages jour={plusJours(jour, -6)} />
        <Assistant />
      </div>
      <Qualite jour={jour} />
    </div>
  );
}

/** Ce que l'administration regarde en premier. Aucun nom de patient ici. */
export function VueEnsemble({ compteLesEchecs }: { compteLesEchecs: boolean }) {
  return (
    <Shell title="Vue d'ensemble">
      <CapabilityGate capability={CAPABILITY.ANALYTICS_ADMIN}>
        <Blocs compteLesEchecs={compteLesEchecs} />
      </CapabilityGate>
    </Shell>
  );
}
