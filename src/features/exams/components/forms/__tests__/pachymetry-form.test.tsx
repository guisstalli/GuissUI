import { FormProvider, useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';

import { rtlRender, screen } from '@/testing/test-utils';

import { PachymetryForm } from '../pachymetry-form';

function Ecran() {
  const form = useForm({
    defaultValues: { od: 540, og: 545, cto_od: 15, cto_og: 16 },
  });
  return (
    <FormProvider {...form}>
      <PachymetryForm />
    </FormProvider>
  );
}

describe('PachymetryForm', () => {
  it('une tension normale n’est pas signalée comme anormale', () => {
    rtlRender(<Ecran />);
    expect(screen.getByDisplayValue('15')).toBeInTheDocument();
    expect(screen.queryByText(/valeur anormale/i)).not.toBeInTheDocument();
  });
});
