import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { monterFormulaire } from '../../../utils/__tests__/formulaire-examen';
import {
  mapOcularTensionApiToForm,
  mapPachymetryApiToForm,
} from '../../../utils/api-to-form-mappers';
import {
  mapOcularTensionFormToApi,
  mapPachymetryFormToApi,
} from '../../../utils/form-to-api-mappers';
import { afficherErreurs } from '../../../utils/valider-section';
import { OcularTensionForm } from '../ocular-tension-form';
import { PachymetryForm } from '../pachymetry-form';

const monter = (
  ocularTension: Record<string, unknown> = {},
  pachymetry: Record<string, unknown> = {},
) =>
  monterFormulaire(
    <>
      <OcularTensionForm namePrefix="ocularTension" />
      <PachymetryForm namePrefix="pachymetry" />
    </>,
    { ocularTension, pachymetry },
  );

const TENSION_OD = 'Tension oculaire, Œil droit (OD), en mmHg';
const PACHY_OD = 'Pachymétrie, Œil droit (OD), en µm';
const TO_OD = 'Tension oculaire (TO), Œil droit (OD), en mmHg';
const champ = (name: string) => screen.getByRole('textbox', { name });

describe('Tension oculaire et pachymétrie', () => {
  it('ne dit rien de valeurs normales', () => {
    monter({ od: 21, og: 15 }, { od: 540, og: 545, cto_od: 15, cto_og: 16 });
    expect(
      screen.queryByText(/anormale|suspect|fine|vérifiez/i),
    ).not.toBeInTheDocument();
  });

  it('avertit au-dessus de 21, demande une seconde mesure au-dessus de 30', () => {
    monter({ od: 22, og: 31 });
    expect(
      screen.getByText('Au-dessus de 21 mmHg : glaucome suspect.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Au-dessus de 30 mmHg : reprenez la mesure/),
    ).toBeInTheDocument();
  });

  it('avertit d’une cornée fine et d’une pachymétrie manquante', () => {
    monter({}, { od: 449, og: null, cto_og: 15 });
    expect(
      screen.getByText('Cornée fine (moins de 450 µm).'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Pachymétrie non saisie pour cet œil : vérifiez.'),
    ).toBeInTheDocument();
  });

  it('retire l’avis dès que la pachymétrie de cet œil est saisie', async () => {
    monter({}, { cto_od: 15 });
    await userEvent.type(champ(PACHY_OD), '540');
    expect(
      screen.queryByText(/Pachymétrie non saisie/),
    ).not.toBeInTheDocument();
  });

  it('efface une mesure : elle redevient absente, pas nulle', async () => {
    const { lire } = monter({ od: 15 });
    await userEvent.clear(champ(TENSION_OD));
    expect(lire('ocularTension.od')).toBeNull();
  });

  it.each([
    [TENSION_OD, '0', "Un zéro n'est pas une tension"],
    [TENSION_OD, '61', 'La tension doit être entre 5 et 60 mmHg.'],
    [TO_OD, '540', "C'est une épaisseur en µm"],
    [TO_OD, '15,5', 'Saisissez un nombre entier.'],
    [PACHY_OD, '300', 'La pachymétrie doit être entre 400 et 700 µm.'],
  ])('refuse « %s » = %s sous son champ', async (nom, saisie, message) => {
    const { form } = monter();
    await userEvent.type(champ(nom), saisie);
    await act(async () => {
      await afficherErreurs(form, ['ocularTension', 'pachymetry']);
    });
    expect(champ(nom)).toBeInvalid();
    expect(screen.getByText(new RegExp(message))).toBeInTheDocument();
  });

  it('rouvrir puis enregistrer sans rien changer renvoie les mêmes valeurs', () => {
    const { form } = monter(
      mapOcularTensionApiToForm({ id: 1, od: '14.50', og: null }),
      mapPachymetryApiToForm({
        id: 1,
        od: '320.00',
        og: null,
        cto_od: null,
        cto_og: 15,
      }),
    );
    expect(
      mapOcularTensionFormToApi(form.getValues('ocularTension') as never),
    ).toEqual({ od: 14.5, og: null });
    expect(
      mapPachymetryFormToApi(form.getValues('pachymetry') as never),
    ).toEqual({ od: 320, og: null, cto_od: null, cto_og: 15 });
  });
});
