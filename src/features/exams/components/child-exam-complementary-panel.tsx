'use client';

import type { ReactNode } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PastilleFait } from '@/components/ui/onglets-liens/onglets-liens';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BiomicroscopyAnteriorForm } from '@/features/exams/components/forms/biomicroscopy-anterior-form';
import { BiomicroscopyPosteriorForm } from '@/features/exams/components/forms/biomicroscopy-posterior-form';
import { ExamensAdditionelsSection } from '@/features/exams/components/forms/examens-additionnels-section';
import { PerimetryForm } from '@/features/exams/components/forms/perimetry-form';
import { PlaintesForm } from '@/features/exams/components/forms/plaintes-form';

import type { ComplementarySubsection } from '../types/child-exam-page';

import { ChildExamPied } from './child-exam-pied';
import { ExamAttachmentsSection } from './exam-attachments-section';

const ONGLETS: [ComplementarySubsection, string][] = [
  ['plaintes', 'Plaintes'],
  ['biomicroscopy', 'Biomicroscopie'],
  ['perimetry', 'Périmétrie'],
  ['attachments', 'Pièces jointes'],
];

interface ChildExamComplementaryPanelProps {
  complementarySubsection: ComplementarySubsection;
  setComplementarySubsection: (s: ComplementarySubsection) => void;
  /** Onglets dont le serveur a déjà une valeur. */
  faits: Partial<Record<ComplementarySubsection, boolean>> | undefined;
  lecture: boolean;
  isSaving: boolean;
  handleSaveComplementary: () => Promise<boolean>;
  clinicalExamId?: number;
  ouvrirClinique: () => Promise<number | null>;
  onContinuer: () => void;
}

function Biomicroscopie({ cote }: { cote: 'od' | 'og' }) {
  const oeil = cote === 'od' ? 'OD' : 'OG';
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Biomicroscopie — {oeil}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <BiomicroscopyAnteriorForm
          namePrefix={`${cote}.bp_sg_anterieur`}
          eyeLabel={oeil}
        />
        <BiomicroscopyPosteriorForm
          namePrefix={`${cote}.bp_sg_posterieur`}
          eyeLabel={oeil}
        />
      </CardContent>
    </Card>
  );
}

/**
 * Plaintes, biomicroscopie, périmétrie et fichiers. La biomicroscopie des deux
 * yeux est exigée pour terminer l'examen d'un enfant (PRE-4).
 */
export function ChildExamComplementaryPanel({
  complementarySubsection,
  setComplementarySubsection,
  faits,
  lecture,
  isSaving,
  handleSaveComplementary,
  clinicalExamId,
  ouvrirClinique,
  onContinuer,
}: ChildExamComplementaryPanelProps) {
  const contenus: Record<ComplementarySubsection, ReactNode> = {
    plaintes: <PlaintesForm namePrefix="plaintes" />,
    biomicroscopy: (
      <div className="space-y-4">
        <Biomicroscopie cote="od" />
        <Biomicroscopie cote="og" />
      </div>
    ),
    perimetry: (
      <>
        <PerimetryForm namePrefix="perimetry" lectureSeule={lecture} />
        <ExamensAdditionelsSection
          namePrefix="perimetry"
          lectureSeule={lecture}
        />
      </>
    ),
    attachments: (
      <ExamAttachmentsSection
        clinicalExamId={clinicalExamId}
        ouvrirClinique={ouvrirClinique}
        lectureSeule={lecture}
      />
    ),
  };
  const rang = ONGLETS.findIndex(([id]) => id === complementarySubsection);
  const suivant = ONGLETS[rang + 1]?.[0];

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-base font-semibold">Examens complémentaires</h2>
      <Tabs
        value={complementarySubsection}
        onValueChange={(id) =>
          setComplementarySubsection(id as ComplementarySubsection)
        }
      >
        <TabsList variant="ligne" aria-label="Examens complémentaires">
          {ONGLETS.map(([id, libelle]) => (
            <TabsTrigger key={id} value={id}>
              {libelle} {faits?.[id] && <PastilleFait />}
            </TabsTrigger>
          ))}
        </TabsList>
        {ONGLETS.map(([id]) => (
          <TabsContent key={id} value={id} className="pt-3">
            {/* Ces deux onglets se bloquent eux-mêmes : en lecture, un fichier
                se télécharge et une carte s'ouvre encore. */}
            <fieldset
              disabled={lecture && id !== 'attachments' && id !== 'perimetry'}
              className="min-w-0"
            >
              {contenus[id]}
            </fieldset>
          </TabsContent>
        ))}
      </Tabs>
      <ChildExamPied
        lecture={lecture}
        sansSaisie={complementarySubsection === 'attachments'}
        isSaving={isSaving}
        onEnregistrer={handleSaveComplementary}
        onContinuer={() =>
          suivant ? setComplementarySubsection(suivant) : onContinuer()
        }
      />
    </div>
  );
}
