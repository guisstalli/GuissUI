'use client';

import { PastilleFait } from '@/components/ui/onglets-liens/onglets-liens';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OcularTensionForm } from '@/features/exams/components/forms/ocular-tension-form';
import { PachymetryForm } from '@/features/exams/components/forms/pachymetry-form';
import { RefractionForm } from '@/features/exams/components/forms/refraction-form';
import { VisualAcuityForm } from '@/features/exams/components/forms/visual-acuity-form';
import type { TechnicalSubsection } from '@/features/exams/types/adult-exam';
import { TITRES_ECRANS } from '@/features/exams/utils/parcours-examen';

import type { SectionStatus } from './adult-exam-types';

interface AdultExamTechnicalPanelProps {
  technicalSubsection: TechnicalSubsection;
  setTechnicalSubsection: (s: TechnicalSubsection) => void;
  sectionStatus: SectionStatus;
  lectureSeule: boolean;
  /** Bouton de l'écran ouvert. */
  pied: React.ReactNode;
}

const ONGLETS = ['acuity', 'refraction', 'tension'] as const;

export function AdultExamTechnicalPanel({
  technicalSubsection,
  setTechnicalSubsection,
  sectionStatus,
  lectureSeule,
  pied,
}: AdultExamTechnicalPanelProps) {
  return (
    <section
      aria-label="Mesures techniques"
      className="rounded-xl border border-border bg-card shadow-sm"
    >
      <Tabs
        value={technicalSubsection}
        onValueChange={(v) => setTechnicalSubsection(v as TechnicalSubsection)}
        className="gap-0"
      >
        <TabsList
          variant="ligne"
          aria-label="Mesures techniques"
          className="px-4 sm:px-6"
        >
          {ONGLETS.map((onglet) => (
            <TabsTrigger key={onglet} value={onglet}>
              {TITRES_ECRANS[onglet]}
              {sectionStatus.technical[onglet] && <PastilleFait />}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* La réfraction se bloque elle-même : sa rétinoscopie s'ouvre encore
            en lecture. */}
        <fieldset
          disabled={lectureSeule && technicalSubsection !== 'refraction'}
          className="min-w-0 p-4 sm:p-6"
        >
          <TabsContent value="acuity">
            <VisualAcuityForm namePrefix="visualAcuity" />
          </TabsContent>
          <TabsContent value="refraction">
            <RefractionForm
              namePrefix="refraction"
              lectureSeule={lectureSeule}
            />
          </TabsContent>
          <TabsContent value="tension" className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Tension oculaire et pachymétrie
              </h2>
              <p className="text-sm text-muted-foreground">
                Mesure œil par œil
              </p>
            </div>
            <div className="grid items-start gap-5 lg:grid-cols-3">
              <OcularTensionForm namePrefix="ocularTension" />
              <PachymetryForm namePrefix="pachymetry" />
            </div>
          </TabsContent>
        </fieldset>
      </Tabs>
      {pied}
    </section>
  );
}
