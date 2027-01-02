'use client';

import { Check, Circle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import type { Section } from '@/features/exams/types/adult-exam';
import { cn } from '@/lib/utils';

import type { AdultExamPatient, SectionStatus } from './adult-exam-types';

interface AdultExamSidebarSection {
  id: Section;
  title: string;
  icon: LucideIcon;
}

interface AdultExamSidebarProps {
  patient: AdultExamPatient;
  sections: AdultExamSidebarSection[];
  activeSection: Section;
  setActiveSection: (s: Section) => void;
  sectionStatus: SectionStatus;
  technicalCompleted: number;
  clinicalCompleted: number;
  totalTechnical: number;
  totalClinical: number;
  isComplete: boolean;
}

export function AdultExamSidebar({
  patient,
  sections,
  activeSection,
  setActiveSection,
  sectionStatus,
  technicalCompleted,
  clinicalCompleted,
  totalTechnical,
  totalClinical,
  isComplete,
}: AdultExamSidebarProps) {
  return (
    <aside className="size-full overflow-y-auto border-r border-border bg-card p-4">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-foreground">Sections</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Progression de l&apos;examen
        </p>
      </div>

      <nav aria-label="Exam sections">
        <ul className="space-y-1">
          {sections.map((section) => {
            const isActive = activeSection === section.id;
            let statusText = '';
            let statusIcon = (
              <Circle className="text-muted-foreground/50 size-4" />
            );

            if (section.id === 'technical') {
              statusText = `${technicalCompleted}/${totalTechnical}`;
              if (technicalCompleted === totalTechnical) {
                statusIcon = <Check className="size-4 text-primary" />;
              }
            } else if (section.id === 'clinical') {
              statusText = `${clinicalCompleted}/${totalClinical}`;
              if (clinicalCompleted === totalClinical) {
                statusIcon = <Check className="size-4 text-primary" />;
              }
            } else if (section.id === 'conclusion') {
              statusText = sectionStatus.conclusion ? 'Complété' : 'En attente';
              if (sectionStatus.conclusion) {
                statusIcon = <Check className="size-4 text-primary" />;
              }
            } else if (section.id === 'experience') {
              statusText = '';
            }

            return (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                  )}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <section.icon
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="flex-1 text-left">{section.title}</span>
                  <span className="text-xs">{statusText}</span>
                  {statusIcon}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Patient Info */}
      <div className="bg-muted/30 mt-6 rounded-lg border border-border p-3">
        <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Patient
        </h3>
        <p className="mt-1 text-sm font-medium text-foreground">
          {patient.lastName}, {patient.firstName}
        </p>
        <p className="text-xs text-muted-foreground">
          {patient.age} ans, {patient.sex}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1">
          <Badge variant="secondary">Adulte</Badge>
          {patient.hasDriver && <Badge variant="secondary">Conducteur</Badge>}
          <Badge variant={isComplete ? 'default' : 'outline'}>
            {isComplete ? 'Terminé' : 'En cours'}
          </Badge>
        </div>
      </div>
    </aside>
  );
}
