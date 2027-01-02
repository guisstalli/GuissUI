import { zodResolver } from '@hookform/resolvers/zod';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form';

import { QueryWrapper } from '@/testing/query-wrapper';

import {
  type AdultExamFormValues,
  adultExamSchema,
} from '../../types/adult-exam';

/** Monte un écran d'examen dans un vrai formulaire, avec ses règles. */
export function monterFormulaire(
  ecran: ReactElement,
  valeurs: Record<string, unknown> = {},
) {
  let form!: UseFormReturn<AdultExamFormValues>;
  function Cadre() {
    form = useForm<AdultExamFormValues>({
      resolver: zodResolver(adultExamSchema),
      defaultValues: valeurs as never,
    });
    return <FormProvider {...form}>{ecran}</FormProvider>;
  }
  render(<Cadre />, { wrapper: QueryWrapper });
  return {
    form,
    lire: (champ: string): unknown => form.getValues(champ as never),
  };
}
