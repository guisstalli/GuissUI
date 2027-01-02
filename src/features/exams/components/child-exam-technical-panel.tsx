'use client';

import type { ReactNode } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { PastilleFait } from '@/components/ui/onglets-liens/onglets-liens';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OcularTensionForm } from '@/features/exams/components/forms/ocular-tension-form';
import { PachymetryForm } from '@/features/exams/components/forms/pachymetry-form';
import { RefractionForm } from '@/features/exams/components/forms/refraction-form';
import { VisualAcuityForm } from '@/features/exams/components/forms/visual-acuity-form';

import type { AlerteSaisieApi } from '../types/api-schemas';
import type { TechnicalSubsection } from '../types/child-exam-page';

import { ChildExamPied } from './child-exam-pied';

const ONGLETS: [TechnicalSubsection, string][] = [
  ['acuity', 'Acuité visuelle'],
  ['refraction', 'Réfraction'],
  ['tension', 'Tension oculaire – Pachymétrie'],
];

/** Onglet où corriger ce que signale une alerte ; l'acuité pour un code inconnu. */
const ONGLET_ALERTE: Record<string, TechnicalSubsection> = {
  acuite_dix_dixiemes_myopie: 'refraction',
  anisometropie: 'refraction',
  tension_a_confirmer: 'tension',
};

interface ChildExamTechnicalPanelProps {
  technicalSubsection: TechnicalSubsection;
  setTechnicalSubsection: (s: TechnicalSubsection) => void;
  /** Onglets dont le serveur a déjà une valeur. */
  faits: Record<TechnicalSubsection, boolean> | undefined;
  /** Contrôles de l'API sans avis sous leur champ : ils ne bloquent rien. */
  alertes: readonly AlerteSaisieApi[];
  lecture: boolean;
  isSaving: boolean;
  handleSaveTechnical: () => Promise<boolean>;
  /** Après le dernier onglet. */
  onContinuer: () => void;
}

export function ChildExamTechnicalPanel({
  technicalSubsection,
  setTechnicalSubsection,
  faits,
  alertes,
  lecture,
  isSaving,
  handleSaveTechnical,
  onContinuer,
}: ChildExamTechnicalPanelProps) {
  const contenus: Record<TechnicalSubsection, ReactNode> = {
    acuity: <VisualAcuityForm namePrefix="visualAcuity" />,
    refraction: (
      <RefractionForm namePrefix="refraction" enfant lectureSeule={lecture} />
    ),
    tension: (
      // Les deux mesures se lisent ensemble et partent ensemble.
      <div className="grid items-start gap-5 lg:grid-cols-3">
        <OcularTensionForm namePrefix="ocularTension" />
        <PachymetryForm namePrefix="pachymetry" />
      </div>
    ),
  };
  const rang = ONGLETS.findIndex(([id]) => id === technicalSubsection);
  const suivant = ONGLETS[rang + 1]?.[0];

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-base font-semibold">Examen technique</h2>
      <Tabs
        value={technicalSubsection}
        onValueChange={(id) =>
          setTechnicalSubsection(id as TechnicalSubsection)
        }
      >
        <TabsList variant="ligne" aria-label="Mesures techniques">
          {ONGLETS.map(([id, libelle]) => (
            <TabsTrigger key={id} value={id}>
              {libelle} {faits?.[id] && <PastilleFait />}
            </TabsTrigger>
          ))}
        </TabsList>
        {ONGLETS.map(([id]) => (
          <TabsContent key={id} value={id} className="space-y-4 pt-3">
            {alertes
              .filter(({ code }) => (ONGLET_ALERTE[code] ?? 'acuity') === id)
              .map(({ code, oeil, message }) => (
                <Bandeau key={`${code}-${oeil}`}>{message}</Bandeau>
              ))}
            {/* La réfraction se bloque elle-même : sa rétinoscopie s'ouvre
                encore en lecture. */}
            <fieldset
              disabled={lecture && id !== 'refraction'}
              className="min-w-0"
            >
              {contenus[id]}
            </fieldset>
          </TabsContent>
        ))}
      </Tabs>
      <ChildExamPied
        lecture={lecture}
        isSaving={isSaving}
        onEnregistrer={handleSaveTechnical}
        onContinuer={() =>
          suivant ? setTechnicalSubsection(suivant) : onContinuer()
        }
      />
    </div>
  );
}
