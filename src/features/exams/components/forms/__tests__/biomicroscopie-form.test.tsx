import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { monterFormulaire } from '../../../utils/__tests__/formulaire-examen';
import {
  mapBiomicroscopyAnteriorApiToForm,
  mapBiomicroscopyPosteriorApiToForm,
} from '../../../utils/api-to-form-mappers';
import {
  mapBiomicroscopyAnteriorFormToApi,
  mapBiomicroscopyPosteriorFormToApi,
} from '../../../utils/form-to-api-mappers';
import { afficherErreurs } from '../../../utils/valider-section';
import { BiomicroscopyAnteriorForm } from '../biomicroscopy-anterior-form';
import { BiomicroscopyPosteriorForm } from '../biomicroscopy-posterior-form';

type Valeurs = Record<string, unknown>;

const OD = 'Œil droit (OD)';
const OG = 'Œil gauche (OG)';
const ANT = 'od.bp_sg_anterieur';
const POST = 'od.bp_sg_posterieur';

const monterAnterieur = (valeurs: Valeurs = {}) =>
  monterFormulaire(
    <BiomicroscopyAnteriorForm namePrefix={ANT} eyeLabel={OD} />,
    { od: { bp_sg_anterieur: valeurs } },
  );

const monterPosterieur = (od: Valeurs = {}, og: Valeurs = {}) =>
  monterFormulaire(
    <>
      <BiomicroscopyPosteriorForm namePrefix={POST} eyeLabel={OD} />
      <BiomicroscopyPosteriorForm
        namePrefix="og.bp_sg_posterieur"
        eyeLabel={OG}
      />
    </>,
    { od: { bp_sg_posterieur: od }, og: { bp_sg_posterieur: og } },
  );

const carte = (oeil: string) =>
  within(screen.getByRole('region', { name: new RegExp(oeil.slice(0, 9)) }));
const etat = (name: string) =>
  userEvent.click(carte(OD).getByRole('radio', { name }));
const choisir = async (libelle: string, option: string) => {
  await userEvent.click(
    screen.getByRole('combobox', { name: `${OD}, ${libelle}` }),
  );
  await userEvent.click(await screen.findByRole('option', { name: option }));
};
const valider = async (
  form: Parameters<typeof afficherErreurs>[0],
  bloc: string,
) => {
  let champs: string[] = [];
  await act(async () => {
    champs = (await afficherErreurs(form, [bloc])).map(({ chemin }) =>
      chemin.slice(bloc.length + 1),
    );
  });
  return champs.sort();
};

describe('Biomicroscopie : état de l’œil', () => {
  it('n’affirme rien d’avance (C23) et n’exige rien', async () => {
    const { form } = monterAnterieur({ segment: null });

    expect(screen.getByText('À choisir')).toBeInTheDocument();
    screen
      .getAllByRole('radio')
      .forEach((radio) => expect(radio).not.toBeChecked());
    expect(screen.queryByText('Structures')).not.toBeInTheDocument();
    expect(await valider(form as never, ANT)).toEqual([]);
  });

  it('une lésion ouvre neuf structures facultatives, sans rien réclamer', async () => {
    const { lire, form } = monterAnterieur();
    await etat('Présence de lésion');

    expect(lire(`${ANT}.segment`)).toBe('PRESENCE_LESION');
    expect(screen.getAllByRole('combobox')).toHaveLength(9);
    expect(screen.queryByText(/vérifiez/)).not.toBeInTheDocument();
    expect(await valider(form as never, ANT)).toEqual([]);
  });

  it('un état choisi par erreur se retire, à la souris comme au clavier', async () => {
    // Pour l'API, un état suffit à dire l'œil examiné.
    const { lire } = monterAnterieur();
    await etat('Normal');
    await etat('Normal');
    expect(lire(`${ANT}.segment`)).toBeNull();
    expect(screen.getByText('À choisir')).toBeInTheDocument();
    expect(
      mapBiomicroscopyAnteriorFormToApi(lire(ANT) as never).segment,
    ).toBeNull();

    await etat('Remaniement total');
    await userEvent.keyboard(' ');
    expect(lire(`${ANT}.segment`)).toBeNull();
    screen
      .getAllByRole('radio')
      .forEach((radio) => expect(radio).not.toBeChecked());
  });

  it('retirer l’état garde les structures et le C/D déjà saisis', async () => {
    const { lire } = monterPosterieur({
      segment: 'PRESENCE_LESION',
      macula: 'DMLA',
      cd: 0.3,
    });
    await etat('Présence de lésion');
    expect(lire(`${POST}.segment`)).toBeNull();
    expect(lire(`${POST}.macula`)).toBe('DMLA');
    expect(lire(`${POST}.cd`)).toBe(0.3);
    expect(screen.getByText('Structures')).toBeInTheDocument();
  });

  it('garde les structures en remaniement total, les vide à « Normal »', async () => {
    const { lire } = monterAnterieur({
      segment: 'PRESENCE_LESION',
      iris: 'AUTRES',
      iris_autres: 'nævus',
    });
    await etat('Remaniement total');
    expect(lire(`${ANT}.iris`)).toBe('AUTRES');
    expect(screen.getByText('Structures')).toBeInTheDocument();

    await etat('Normal');
    expect(lire(`${ANT}.iris`)).toBeNull();
    expect(lire(`${ANT}.iris_autres`)).toBeNull();
    expect(screen.queryByText('Structures')).not.toBeInTheDocument();
  });
});

describe('Biomicroscopie : segment antérieur', () => {
  it('« Autre » exige une précision, effacée avec lui', async () => {
    const { lire, form } = monterAnterieur({ segment: 'PRESENCE_LESION' });
    await choisir('Cornée', 'Autre');
    expect(await valider(form as never, ANT)).toEqual(['cornee_autre']);

    await userEvent.type(
      screen.getByRole('textbox', { name: /Cornée, Précisez/ }),
      'taie',
    );
    expect(await valider(form as never, ANT)).toEqual([]);

    await choisir('Cornée', "Opacité dans l'axe");
    expect(lire(`${ANT}.cornee_autre`)).toBeNull();
  });

  it('une transparence anormale exige type et quantité', async () => {
    const { lire, form } = monterAnterieur({ segment: 'PRESENCE_LESION' });
    await choisir('Transparence', 'Anormale');
    expect(await valider(form as never, ANT)).toEqual([
      'quantite_anomalie',
      'type_anomalie_value',
    ]);

    await choisir("Type d'anomalie obligatoire", 'Autre');
    await choisir('Quantité obligatoire', "Atteignant l'aire pupillaire");
    expect(await valider(form as never, ANT)).toEqual(['type_anomalie_autre']);

    await choisir('Transparence', 'Normale');
    expect(lire(`${ANT}.type_anomalie_value`)).toBeNull();
    expect(lire(`${ANT}.quantite_anomalie`)).toBeNull();
  });

  it('une structure choisie par erreur se retire', async () => {
    const { lire } = monterAnterieur({
      segment: 'PRESENCE_LESION',
      pupille: 'MYOSIS',
    });
    await choisir('Pupille', 'Choisir…');
    expect(lire(`${ANT}.pupille`)).toBeNull();
  });
});

describe('Biomicroscopie : segment postérieur', () => {
  const cd = (oeil = OD) =>
    screen.getByRole('textbox', {
      name: new RegExp(`${oeil.slice(0, 9)}.*C/D`),
    });
  const explication = () =>
    screen.queryByRole('radiogroup', { name: /papille normale avec un C\/D/ });

  it('prend le C/D quel que soit l’état, et le garde à « Normal »', async () => {
    const { lire } = monterPosterieur();
    await userEvent.type(cd(), '0,3');
    await etat('Présence de lésion');
    await etat('Normal');
    expect(lire(`${POST}.cd`)).toBe(0.3);
  });

  it.each(['0', '1,2'])('refuse un C/D de %s', async (saisie) => {
    const { form } = monterPosterieur();
    await userEvent.type(cd(), saisie);
    expect(await valider(form as never, POST)).toEqual(['cd']);
    expect(cd()).toBeInvalid();
  });

  it('papille normale et C/D élevé : exige une explication, puis l’oublie si elle ne vaut plus', async () => {
    const { lire, form } = monterPosterieur({ segment: 'PRESENCE_LESION' });
    await userEvent.type(cd(), '0,4');
    expect(explication()).not.toBeInTheDocument();

    await choisir('Papille', 'Normale');
    expect(await valider(form as never, POST)).toEqual(['papille_explication']);

    await userEvent.click(screen.getByRole('radio', { name: 'ISNT normal' }));
    expect(lire(`${POST}.papille_explication`)).toBe('isnt_normal');
    expect(await valider(form as never, POST)).toEqual([]);

    await userEvent.clear(cd());
    await userEvent.type(cd(), '0,2');
    expect(explication()).not.toBeInTheDocument();
    expect(lire(`${POST}.papille_explication`)).toBeNull();
  });

  // L'API arrondit au dixième (un demi monte) AVANT d'appliquer ses règles.
  it('juge le C/D arrondi comme l’API et dit ce qui sera enregistré', async () => {
    const { lire, form } = monterPosterieur({ papille: 'NORMALE' });
    await userEvent.type(cd(), '0,35');

    expect(
      screen.getByText('Sera enregistré 0,4 (au dixième).'),
    ).toBeInTheDocument();
    expect(explication()).toBeInTheDocument();
    expect(await valider(form as never, POST)).toEqual(['papille_explication']);
    expect(lire(`${POST}.cd`)).toBe(0.35);

    await userEvent.clear(cd());
    await userEvent.type(cd(), '0,34');
    expect(
      screen.getByText('Sera enregistré 0,3 (au dixième).'),
    ).toBeInTheDocument();
    expect(explication()).not.toBeInTheDocument();
    expect(await valider(form as never, POST)).toEqual([]);

    await userEvent.clear(cd());
    await userEvent.type(cd(), '0,3');
    expect(screen.queryByText(/Sera enregistré/)).not.toBeInTheDocument();
  });

  it('un C/D qui deviendrait 0 est refusé ici, pas par l’API', async () => {
    const { form } = monterPosterieur();
    await userEvent.type(cd(), '0,04');
    expect(await valider(form as never, POST)).toEqual(['cd']);
    expect(
      screen.getByText(/Arrondi au dixième, ce C\/D serait enregistré 0/),
    ).toBeInTheDocument();
  });

  it('compare les deux yeux sur les valeurs arrondies', () => {
    monterPosterieur({ cd: 0.45 }, { cd: 0.34 });
    expect(
      screen.getByText('Écart de C/D entre les deux yeux : vérifiez.'),
    ).toBeInTheDocument();
  });

  it('fait vérifier un écart de C/D de 0,2 entre les yeux, une seule fois', () => {
    monterPosterieur({ cd: 0.5 }, { cd: 0.3 });
    expect(
      screen.getByText('Écart de C/D entre les deux yeux : vérifiez.'),
    ).toBeInTheDocument();
  });

  it('ne dit rien sous 0,2', () => {
    monterPosterieur({ cd: 0.4 }, { cd: 0.3 });
    expect(screen.queryByText(/Écart de C\/D/)).not.toBeInTheDocument();
  });
});

describe('Biomicroscopie : rouvrir puis enregistrer sans rien changer', () => {
  const anterieur = {
    segment: 'REMANIEMENT_TOTAL',
    cornee: 'AUTRE',
    cornee_autre: 'taie',
    profondeur: null,
    transparence: 'NORMAL',
    // Reste d'un ancien enregistrement : on n'y touche pas à l'ouverture.
    type_anomalie_value: 'PIGMENTS',
    type_anomalie_autre: null,
    quantite_anomalie: null,
    pupille: 'MYOSIS',
    axe_visuel: null,
    rpm: null,
    iris: null,
    iris_autres: null,
    cristallin: 'APHAKIE',
    position_cristallin: null,
  };
  const posterieur = {
    segment: 'PRESENCE_LESION',
    vitre: null,
    vitre_autres: null,
    papille: 'NORMALE',
    papille_autres: null,
    macula: 'DMLA',
    retine_peripherique: null,
    retine_peripherique_autre: null,
    vaissaux_retinien: null,
    papille_explication: 'physiologique',
    cd: '0.45',
    observation: 'à revoir',
  };

  it.each([anterieur, { ...anterieur, segment: null }])(
    'antérieur, état %o',
    (api) => {
      const { form } = monterAnterieur(
        mapBiomicroscopyAnteriorApiToForm(api as never) as never,
      );
      expect(
        mapBiomicroscopyAnteriorFormToApi(form.getValues(ANT) as never),
      ).toEqual(api);
    },
  );

  it.each([
    posterieur,
    { ...posterieur, segment: 'NORMAL' },
    { ...posterieur, cd: null, segment: null },
  ])('postérieur, état %o', (api) => {
    const { form } = monterPosterieur(
      mapBiomicroscopyPosteriorApiToForm(api as never) as never,
    );
    expect(
      mapBiomicroscopyPosteriorFormToApi(form.getValues(POST) as never),
    ).toEqual(api);
  });
});
