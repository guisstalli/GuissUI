import type { UseFormReturn } from 'react-hook-form';

import { Input } from '@/components/ui/form/input';
import { Label } from '@/components/ui/form/label';
import {
  nombreOuVide,
  type OrdonnanceFormValues,
} from '@/features/exams/utils/ordonnance-schema';

const COLONNES = [
  { cle: 'sphere', nom: 'Sphère' },
  { cle: 'cylindre', nom: 'Cylindre' },
  { cle: 'axe', nom: 'Axe (°)' },
] as const;

const NOMS_OEIL = { od: 'œil droit', og: 'œil gauche' } as const;

interface OrdonnanceCorrectionSectionProps {
  form: UseFormReturn<OrdonnanceFormValues>;
}

/** Sphère, cylindre et axe : vision de loin. Addition : vision de près. */
export function OrdonnanceCorrectionSection({
  form,
}: OrdonnanceCorrectionSectionProps) {
  const champ = { setValueAs: nombreOuVide };
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Correction par œil</caption>
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th scope="col" className="w-10 pb-2 text-left font-medium">
                Œil
              </th>
              {COLONNES.map(({ cle, nom }) => (
                <th
                  key={cle}
                  scope="col"
                  className="pb-2 text-center font-medium"
                >
                  {nom}
                </th>
              ))}
              <th scope="col" className="pb-2 text-center font-medium">
                Addition
              </th>
            </tr>
          </thead>
          <tbody>
            {(['od', 'og'] as const).map((oeil) => (
              <tr key={oeil} className="border-b border-border">
                <th
                  scope="row"
                  className="py-2 pr-2 text-left font-semibold uppercase"
                >
                  {oeil}
                </th>
                {COLONNES.map(({ cle, nom }) => (
                  <td key={cle} className="px-1 py-2">
                    <Input
                      type="number"
                      aria-label={`${nom}, ${NOMS_OEIL[oeil]}`}
                      step={cle === 'axe' ? '1' : '0.25'}
                      min={cle === 'axe' ? '0' : undefined}
                      max={cle === 'axe' ? '180' : undefined}
                      className="mx-auto w-20 text-center"
                      {...form.register(`${oeil}.${cle}`, champ)}
                    />
                  </td>
                ))}
                <td className="px-1 py-2">
                  <Input
                    type="number"
                    aria-label={`Addition, ${NOMS_OEIL[oeil]}`}
                    step="0.25"
                    className="mx-auto w-20 text-center"
                    {...form.register(`addition_${oeil}` as const, champ)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor="ordonnance-dp">Distance pupillaire (mm)</Label>
        <Input
          id="ordonnance-dp"
          type="number"
          step="0.5"
          className="w-24"
          {...form.register('dp', champ)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ordonnance-options">Options des verres</Label>
        <Input
          id="ordonnance-options"
          placeholder="Ex. : antireflets, durcis, photochromiques"
          {...form.register('notes_generales')}
        />
      </div>
    </div>
  );
}
