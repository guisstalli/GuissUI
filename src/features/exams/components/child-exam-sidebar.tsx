'use client';

import { Check, Circle, type LucideIcon } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress/progress';
import { cn } from '@/lib/utils';

type Section = 'technical' | 'clinical' | 'complementary' | 'conclusion';

interface SectionStatus {
  technical: boolean;
  clinical: boolean;
  complementary: boolean;
  conclusion: boolean;
}

interface SidebarSection {
  id: Section;
  title: string;
  icon: LucideIcon;
}

interface ChildExamSidebarPatient {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  sex: string;
  medicalRecordNumber: string;
}

interface ChildExamSidebarProps {
  patient: ChildExamSidebarPatient;
  visibleSections: SidebarSection[];
  completedCount: number;
  totalCount: number;
  activeSection: Section;
  setActiveSection: (s: Section) => void;
  sectionStatus: SectionStatus;
}

export function ChildExamSidebar({
  patient,
  visibleSections,
  completedCount,
  totalCount,
  activeSection,
  setActiveSection,
  sectionStatus,
}: ChildExamSidebarProps) {
  return (
    <aside className="size-full overflow-y-auto border-r border-border bg-card p-4">
      <div className="mb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Sections</h2>
          <span className="text-xs font-medium text-muted-foreground">
            {completedCount}/{totalCount}
          </span>
        </div>
        <Progress
          value={totalCount > 0 ? (completedCount / totalCount) * 100 : 0}
          className={cn(
            'mt-2 h-1.5',
            completedCount === totalCount && totalCount > 0
              ? '[&>div]:bg-emerald-500'
              : '',
          )}
        />
      </div>

      <nav aria-label="Exam sections">
        <ul className="space-y-1">
          {visibleSections.map((section) => {
            const isActive = activeSection === section.id;
            const isDone = sectionStatus[section.id];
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
                  {isDone ? (
                    <Check className="size-4 text-primary" />
                  ) : (
                    <Circle className="text-muted-foreground/50 size-4" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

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
        <div className="mt-2">
          <Badge variant="secondary">Enfant</Badge>
        </div>
      </div>

      <Button variant="outline" size="sm" className="mt-6 w-full" asChild>
        <Link href={patient.id ? `/patients/${patient.id}` : '/patients'}>
          ← Retour patient
        </Link>
      </Button>
    </aside>
  );
}
