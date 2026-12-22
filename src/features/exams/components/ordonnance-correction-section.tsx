import type { UseFormReturn } from 'react-hook-form';
import { Controller } from 'react-hook-form';

import { Checkbox } from '@/components/ui/form/checkbox';
import { Input } from '@/components/ui/form/input';
import { Label } from '@/components/ui/form/label';
import { OrdonnanceFormValues } from '@/features/exams/utils/ordonnance-schema';

interface OrdonnanceCorrectionSectionProps {
  form: UseFormReturn<OrdonnanceFormValues>;
  correctionPrescrit: boolean;
}

export function OrdonnanceCorrectionSection({
  form,
  correctionPrescrit,
}: OrdonnanceCorrectionSectionProps) {
  return (
    <div className="rounded-md border border-border p-4">
      <h3 className="mb-3 text-sm font-semibold">Correction prescrite</h3>

      <div className="mb-4 flex items-center gap-2">
        <Controller
          control={form.control}
          name="correction_prescrit"
          render={({ field }) => (
            <Checkbox
              id="correction_prescrit"
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
        <Label htmlFor="correction_prescrit" className="cursor-pointer">
          Correction prescrite
        </Label>
      </div>

      {correctionPrescrit && (
        <div className="space-y-4">
          {/* OD / OG = réfraction avec correction prescrite (vision de
                      loin) ; Addition = vision de près. */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="w-10 pb-2 text-left font-medium text-muted-foreground">
                    Œil
                  </th>
                  <th className="pb-2 text-center font-medium text-muted-foreground">
                    Sphère
                  </th>
                  <th className="pb-2 text-center font-medium text-muted-foreground">
                    Cylindre
                  </th>
                  <th className="pb-2 text-center font-medium text-muted-foreground">
                    Axe (°)
                  </th>
                  <th className="pb-2 text-center font-medium text-muted-foreground">
                    Addition
                  </th>
                </tr>
              </thead>
              <tbody>
                {(['od', 'og'] as const).map((eye) => (
                  <tr key={eye} className="border-border/50 border-b">
                    <td className="py-2 pr-2 font-semibold uppercase text-foreground">
                      {eye}
                    </td>
                    {(['sphere', 'cylindre', 'axe'] as const).map((field) => (
                      <td key={field} className="px-1 py-2">
                        <Input
                          type="number"
                          step={field === 'axe' ? '1' : '0.25'}
                          min={field === 'axe' ? '0' : undefined}
                          max={field === 'axe' ? '180' : undefined}
                          className="w-20 text-center"
                          {...form.register(`${eye}.${field}`)}
                        />
                      </td>
                    ))}
                    <td className="px-1 py-2">
                      <Input
                        type="number"
                        step="0.25"
                        className="w-20 text-center"
                        {...form.register(`addition_${eye}` as const)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* DP unique — en bas */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              DP (distance pupillaire) :
            </span>
            <Input
              type="number"
              step="0.5"
              className="w-24"
              {...form.register('dp')}
            />
            <span className="text-xs text-muted-foreground">mm</span>
          </div>
        </div>
      )}

      {/* ----- Options (mappé sur notes_generales côté backend) ----- */}
      <div className="mt-6 border-t border-border pt-4">
        <Label
          htmlFor="optique_options"
          className="mb-1 block text-xs font-medium text-muted-foreground"
        >
          Options
        </Label>
        <Input
          id="optique_options"
          placeholder="ex : verres antireflets, durci, photochromique…"
          {...form.register('notes_generales')}
        />
      </div>
    </div>
  );
}
