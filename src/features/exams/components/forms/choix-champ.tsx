'use client';

import { useFormContext } from 'react-hook-form';

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface ChoixChampProps {
  name: string;
  libelle: string;
  /** Sujet de la question, dit aux lecteurs d'écran : « Ptosis ». */
  sujet?: string;
  options: readonly (readonly [valeur: string, libelle: string])[];
  obligatoire?: boolean;
  onChoisir?: (valeur: string) => void;
  className?: string;
}

/** Liste courte d'un écran d'examen, sans choix d'avance. */
export function ChoixChamp({
  name,
  libelle,
  sujet,
  options,
  obligatoire = false,
  onChoisir,
  className,
}: ChoixChampProps) {
  const form = useFormContext();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>
            {sujet && <span className="sr-only">{sujet}, </span>}
            {libelle}
            {obligatoire && (
              <>
                {' '}
                <span aria-hidden="true" className="text-danger">
                  *
                </span>
                <span className="sr-only"> obligatoire</span>
              </>
            )}
          </FormLabel>
          <Select
            value={field.value ?? ''}
            onValueChange={(valeur) => {
              field.onChange(valeur || null);
              onChoisir?.(valeur);
            }}
          >
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choisir…" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map(([valeur, texte]) => (
                <SelectItem key={valeur} value={valeur}>
                  {texte}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
