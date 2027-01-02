import { FormProvider, useForm } from 'react-hook-form';
import { describe, expect, test } from 'vitest';

import { rendrePage } from '@/testing/rendre-page';
import { screen } from '@/testing/test-utils';

import { ChampSitePatient } from '../champ-site-patient';

function Wrapper() {
  const form = useForm<{
    site: number | null;
    site_inconnu_motif: string | null;
  }>({
    defaultValues: { site: null, site_inconnu_motif: null },
  });
  return (
    <FormProvider {...form}>
      <ChampSitePatient
        suggestion={{
          site: { id: 7, libelle: 'Dakar Centre' },
          libelle_raison: 'Dernier examen saisi aujourd’hui',
        }}
        selecteur={(valeur, changer) => (
          <select
            aria-label="Site choisi"
            value={valeur ?? ''}
            onChange={(e) =>
              changer(e.target.value ? Number(e.target.value) : null)
            }
          >
            <option value="">Choisir</option>
            <option value="7">Dakar Centre</option>
          </select>
        )}
      />
    </FormProvider>
  );
}

describe('ChampSitePatient — suggestion du jour', () => {
  test('reste vide par défaut, puis remplit sur clic explicite', async () => {
    const user = rendrePage(<Wrapper />);

    expect(screen.getByLabelText('Site choisi')).toHaveValue('');
    const bouton = screen.getByRole('button', {
      name: 'Dakar Centre — Utiliser',
    });
    expect(bouton).toBeVisible();

    await user.click(bouton);
    expect(screen.getByLabelText('Site choisi')).toHaveValue('7');
    expect(
      screen.queryByRole('button', { name: 'Dakar Centre — Utiliser' }),
    ).not.toBeInTheDocument();
  });
});
