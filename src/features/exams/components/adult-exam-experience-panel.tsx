import { Car } from 'lucide-react';
import type { ComponentProps } from 'react';

import { DriverExperienceForm } from '@/features/exams/components/forms/driver-experience-form';

/** Étape « Conduite » d'un conducteur. */
export function AdultExamExperiencePanel(
  props: ComponentProps<typeof DriverExperienceForm>,
) {
  return (
    <section
      aria-label="Conduite"
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex items-center gap-3 border-b border-border p-4 sm:px-6">
        <span
          aria-hidden="true"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-conducteur-subtle text-conducteur"
        >
          <Car className="size-[18px]" />
        </span>
        <h2 className="text-lg font-semibold text-foreground">Conduite</h2>
      </div>
      <DriverExperienceForm {...props} />
    </section>
  );
}
