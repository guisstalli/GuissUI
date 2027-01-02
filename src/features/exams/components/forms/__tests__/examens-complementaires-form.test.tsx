import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { monterFormulaire } from '../../../utils/__tests__/formulaire-examen';
import { mapPerimetryApiToForm } from '../../../utils/api-to-form-mappers';
import { mapPerimetryFormToApi } from '../../../utils/form-to-api-mappers';
import { afficherErreurs } from '../../../utils/valider-section';
import { ExamensComplementairesForm } from '../examens-complementaires-form';

const monter = (
  perimetry: Record<string, unknown> = {},
  { conducteur = false, lectureSeule = false } = {},
) =>
  monterFormulaire(
    <ExamensComplementairesForm
      namePrefix="perimetry"
      conducteur={conducteur}
      lectureSeule={lectureSeule}
    />,
    { perimetry: { pbo: [], examens_additionnels: [], ...perimetry } },
  );

const ouvrir = (name: RegExp) =>
  userEvent.click(screen.getByRole('button', { name }));
const champ = (name: string) => screen.getByRole('textbox', { name });
const ESTERMAN = 'Esterman : % de champ déficitaire';
const examens = (lire: (c: string) => unknown) =>
  lire('perimetry.examens_additionnels');

describe('Examens complémentaires', () => {
  it('montre trois examens fermés, rien de coché d’avance', async () => {
    monter();
    expect(screen.getByText('Aucun renseigné')).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(3);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

    await ouvrir(/Champ visuel/);
    screen.getAllByRole('checkbox').forEach((c) => expect(c).not.toBeChecked());
  });

  it('enregistre constats et limites, et compte l’examen', async () => {
    const { lire } = monter();
    await ouvrir(/Champ visuel/);
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Scotome périphérique' }),
    );
    await userEvent.type(champ('Temporale droite (°)'), '85');

    expect(lire('perimetry.pbo')).toEqual(['SCOTOME_PERIPHERIQUE']);
    expect(lire('perimetry.limite_temporale_droit')).toBe(85);
    expect(screen.getByText('1 renseigné')).toBeInTheDocument();
    expect(screen.getByText('Renseigné')).toBeInTheDocument();
  });

  it.each([
    [true, '13', false],
    [true, '14', true],
    [false, '14', false],
  ])(
    'conducteur = %s, Esterman à %s %%, avis = %s',
    async (conducteur, saisie, avis) => {
      monter({}, { conducteur });
      await ouvrir(/Champ visuel/);
      await userEvent.type(champ(ESTERMAN), saisie);
      expect(
        !!screen.queryByText(
          'Plus de 13 % de champ déficitaire : à signaler dans la conclusion.',
        ),
      ).toBe(avis);
    },
  );

  it('ouvre la carte qui porte une erreur', async () => {
    const { form } = monter({ limite_superieure: 95 });
    await act(async () => {
      await afficherErreurs(form, ['perimetry']);
    });
    expect(champ('Supérieure (°)')).toBeInvalid();
    expect(
      screen.getByText('Valeur impossible : de 0 à 90.'),
    ).toBeInTheDocument();
  });

  it('range l’OCT sous un titre fixe, et le retire une fois vidé', async () => {
    const { lire } = monter();
    await ouvrir(/OCT maculaire/);
    await userEvent.type(champ('OCT maculaire, Résultat'), 'normal');
    expect(examens(lire)).toEqual([
      {
        titre: 'OCT maculaire',
        type_valeur: 'text',
        value: 'normal',
        options: [],
      },
    ]);

    await userEvent.clear(champ('OCT maculaire, Résultat'));
    expect(examens(lire)).toEqual([]);
  });

  it('un autre examen a besoin d’un nom', async () => {
    const { lire, form } = monter();
    await ouvrir(/Autre examen/);
    await userEvent.type(champ('Autre examen, Résultat'), 'RAS');
    await act(async () => {
      await afficherErreurs(form, ['perimetry']);
    });
    expect(
      screen.getByText("Donnez le nom de l'autre examen."),
    ).toBeInTheDocument();

    await userEvent.type(champ('Nom de l’examen obligatoire'), 'Topographie');
    expect(
      screen.queryByText("Donnez le nom de l'autre examen."),
    ).not.toBeInTheDocument();
    expect(examens(lire)).toMatchObject([
      { titre: 'Topographie', value: 'RAS' },
    ]);
  });

  it('se consulte sans se modifier', async () => {
    monter({ score_esternmen: 5 }, { lectureSeule: true });
    await ouvrir(/Champ visuel/);
    expect(champ(ESTERMAN)).toHaveValue('5');
    expect(champ(ESTERMAN)).toBeDisabled();
  });
});

describe('Examens complémentaires : dossiers anciens', () => {
  const anciens = [
    { titre: 'Pression', type_valeur: 'number', value: 12.5 },
    { titre: 'Topographie', type_valeur: 'text', value: 'fait' },
    { titre: 'Dilatation', type_valeur: 'boolean', value: false },
    {
      titre: 'Couleurs',
      type_valeur: 'select',
      value: 'Normale',
      options: ['Normale', 'Autre'],
    },
    { titre: 'Angiographie', type_valeur: 'text', value: 'à refaire' },
  ];

  it('restent lisibles et survivent à un changement voisin', async () => {
    const { lire } = monter({ examens_additionnels: anciens });
    const bloc = screen.getByRole('region', {
      name: 'Autres examens déjà enregistrés',
    });
    expect(bloc).toHaveTextContent('Pression12,5');
    expect(bloc).toHaveTextContent('DilatationNon');
    expect(bloc).toHaveTextContent('CouleursNormale');
    expect(bloc).toHaveTextContent('Angiographieà refaire');

    await ouvrir(/OCT maculaire/);
    await userEvent.type(champ('OCT maculaire, Résultat'), 'x');
    expect((examens(lire) as unknown[]).slice(0, 5)).toEqual(anciens);
  });

  it('rouvrir puis enregistrer sans rien changer renvoie les mêmes valeurs', () => {
    const api = {
      // Possible avec l'ancien écran : gardé tel quel.
      pbo: ['NORMAL', 'SCOTOME_CENTRAL'],
      limite_superieure: '0',
      limite_inferieure: '45.5',
      etendue_horizontal: null,
      limite_temporale_droit: '120',
      limite_temporale_gauche: null,
      score_esternmen: '100',
      examens_additionnels: anciens,
    };
    const { form } = monter(mapPerimetryApiToForm(api as never) as never);
    expect(mapPerimetryFormToApi(form.getValues('perimetry') as never)).toEqual(
      api,
    );
  });
});
