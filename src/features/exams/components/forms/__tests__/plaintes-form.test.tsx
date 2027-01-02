import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { monterFormulaire } from '../../../utils/__tests__/formulaire-examen';
import { mapPlaintesApiToForm } from '../../../utils/api-to-form-mappers';
import { rattacherBase } from '../../../utils/base-saisie';
import { mapPlaintesFormToApi } from '../../../utils/form-to-api-mappers';
import { afficherErreurs } from '../../../utils/valider-section';
import { PlaintesForm } from '../plaintes-form';

const VIDE = {
  eye_symptom: [] as string[],
  autre: null,
  diplopie: null,
  diplopie_type: null,
  strabisme: null,
  strabisme_type: null,
  strabisme_eye: null,
  nystagmus: null,
  nystagmus_eye: null,
  ptosis: null,
  ptosis_eye: null,
  ptosis_type: null,
};

const monter = (plaintes: Partial<Record<keyof typeof VIDE, unknown>> = {}) => {
  const valeurs = { ...VIDE, ...plaintes };
  const outils = monterFormulaire(<PlaintesForm namePrefix="plaintes" />, {
    plaintes: valeurs,
  });
  rattacherBase(outils.form.control, () => ({ plaintes: valeurs }));
  return {
    ...outils,
    lire: (champ: string) => outils.lire(`plaintes.${champ}`),
    valider: async () => {
      let erreurs: string[] = [];
      await act(async () => {
        erreurs = (await afficherErreurs(outils.form, ['plaintes'])).map(
          ({ chemin }) => chemin.replace('plaintes.', ''),
        );
      });
      return erreurs.sort();
    },
  };
};

const cocher = (name: string) =>
  userEvent.click(screen.getByRole('checkbox', { name }));
const choisir = async (liste: string, option: string) => {
  await userEvent.click(screen.getByRole('combobox', { name: liste }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
};

describe('PlaintesForm : la liste', () => {
  it('montre les douze plaintes, aucune choisie d’avance', async () => {
    const { valider } = monter();
    const cases = screen.getAllByRole('checkbox');

    expect(cases).toHaveLength(12);
    cases.forEach((c) => expect(c).not.toBeChecked());
    expect(screen.getByText('Rien de coché')).toBeInTheDocument();
    expect(await valider()).toEqual([]);
  });

  it('compte les plaintes', async () => {
    monter();
    await cocher("Baisse d'acuité visuelle");
    expect(screen.getByText('1 plainte')).toBeInTheDocument();
    await cocher('Rougeur');
    expect(screen.getByText('2 plaintes')).toBeInTheDocument();
  });

  it('« Aucune » efface les plaintes et leurs précisions', async () => {
    const { lire } = monter({
      eye_symptom: ['ROUGEUR', 'PTOSIS', 'AUTRES'],
      autre: 'gêne',
      ptosis: true,
      ptosis_eye: 'od',
      ptosis_type: 'leger',
    });
    await cocher('Aucune');

    expect(lire('eye_symptom')).toEqual(['AUCUN']);
    expect(lire('ptosis')).toBe(false);
    expect(lire('ptosis_eye')).toBeNull();
    expect(lire('ptosis_type')).toBeNull();
    expect(lire('autre')).toBeNull();
    expect(screen.getByText('Aucune plainte')).toBeInTheDocument();
  });

  it('« Aucune » répond non aux quatre plaintes suivies à part, la décocher retire ces réponses', async () => {
    const { lire } = monter();
    const reponses = () =>
      ['diplopie', 'strabisme', 'nystagmus', 'ptosis'].map(lire);
    expect(reponses()).toEqual([null, null, null, null]);
    await cocher('Aucune');
    expect(reponses()).toEqual([false, false, false, false]);
    await cocher('Aucune');
    expect(reponses()).toEqual([null, null, null, null]);

    await cocher('Aucune');
    await cocher('Diplopie');
    expect(reponses()).toEqual([true, null, null, null]);
  });

  it('une plainte retire « Aucune » ; la décocher ne la rétablit pas', async () => {
    const { lire } = monter({ eye_symptom: ['AUCUN'] });
    await cocher('Rougeur');
    expect(lire('eye_symptom')).toEqual(['ROUGEUR']);

    await cocher('Rougeur');
    expect(lire('eye_symptom')).toEqual([]);
  });

  it('« Autres » demande une précision, effacée avec elle', async () => {
    const { lire, valider } = monter();
    await cocher('Autres');
    expect(await valider()).toEqual(['autre']);
    expect(screen.getByText('Précisez la plainte « Autres ».')).toBeVisible();

    await userEvent.type(
      screen.getByRole('textbox', { name: /Précisez la plainte/ }),
      'gêne',
    );
    expect(await valider()).toEqual([]);
    await cocher('Autres');
    expect(lire('autre')).toBeNull();
  });
});

describe('PlaintesForm : les précisions', () => {
  it.each([
    ['Diplopie', 'DIPLOPIE', 'diplopie', ['diplopie_type']],
    [
      'Strabisme',
      'STRABISME',
      'strabisme',
      ['strabisme_eye', 'strabisme_type'],
    ],
    ['Nystagmus', 'NYSTAGMUS', 'nystagmus', ['nystagmus_eye']],
    // PRE-2 : le type est obligatoire pour un ptosis saisi ici.
    ['Ptosis', 'PTOSIS', 'ptosis', ['ptosis_eye', 'ptosis_type']],
  ])(
    '« %s » remplit la liste et la réponse, et exige ses précisions',
    async (libelle, code, cle, manquants) => {
      const { lire, valider } = monter();
      await cocher(libelle);

      expect(lire('eye_symptom')).toEqual([code]);
      expect(lire(cle)).toBe(true);
      expect(
        within(screen.getByRole('group', { name: libelle })).getAllByRole(
          'combobox',
        ),
      ).toHaveLength(manquants.length);
      expect(await valider()).toEqual(manquants);

      await cocher(libelle);
      expect(lire('eye_symptom')).toEqual([]);
      // Décochée, la plainte n'est plus renseignée : ce n'est pas un « non ».
      expect(lire(cle)).toBeNull();
      expect(
        screen.queryByRole('group', { name: libelle }),
      ).not.toBeInTheDocument();
    },
  );

  it('propose léger, modéré et sévère pour un ptosis', async () => {
    const { lire, valider } = monter();
    await cocher('Ptosis');
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Ptosis, Type obligatoire' }),
    );
    expect(
      (await screen.findAllByRole('option')).map((o) => o.textContent),
    ).toEqual(['Léger', 'Modéré', 'Sévère']);
    await userEvent.click(screen.getByRole('option', { name: 'Modéré' }));
    await choisir('Ptosis, Œil concerné obligatoire', 'Les deux yeux');

    expect(lire('ptosis_type')).toBe('modere');
    expect(lire('ptosis_eye')).toBe('odg');
    expect(await valider()).toEqual([]);
  });
});

describe('PlaintesForm : dossiers anciens', () => {
  const caseSeule = { eye_symptom: ['STRABISME'] };
  const reponseSeule = {
    nystagmus: true,
    nystagmus_eye: 'od',
  };

  it('coche la plainte qu’elle vienne de la liste ou de la réponse', () => {
    monter({ ...caseSeule, ...reponseSeule });
    expect(screen.getByRole('checkbox', { name: 'Strabisme' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Nystagmus' })).toBeChecked();
    expect(screen.getByText('2 plaintes')).toBeInTheDocument();
  });

  it('cocher autre chose ne touche pas à ces plaintes', async () => {
    const { lire, valider } = monter({ ...caseSeule, ...reponseSeule });
    await cocher('Rougeur');

    expect(lire('eye_symptom')).toEqual(['STRABISME', 'ROUGEUR']);
    expect(lire('strabisme')).toBeNull();
    expect(lire('nystagmus')).toBe(true);
    expect(await valider()).toEqual([]);
  });

  it('préciser une plainte seulement cochée remplit sa réponse', async () => {
    const { lire, valider } = monter(caseSeule);
    await choisir('Strabisme, Type obligatoire', 'Convergent');

    expect(lire('strabisme')).toBe(true);
    expect(lire('strabisme_type')).toBe('convergent');
    expect(await valider()).toEqual(['strabisme_eye']);
  });

  it.each([
    { ...VIDE },
    { ...VIDE, ...caseSeule, ...reponseSeule },
    { ...VIDE, eye_symptom: ['AUCUN'], autre: 'ancien texte' },
    { ...VIDE, diplopie: false, strabisme: false },
    // Ptosis d'avant le type : il se rouvre et s'enregistre sans qu'on l'invente.
    { ...VIDE, eye_symptom: ['PTOSIS'], ptosis: true, ptosis_eye: 'og' },
  ])('rouvrir puis enregistrer sans rien changer renvoie %o', async (api) => {
    const { form, valider } = monter(
      mapPlaintesApiToForm({ id: 1, ...api } as never) as never,
    );
    expect(mapPlaintesFormToApi(form.getValues('plaintes') as never)).toEqual(
      api,
    );
    expect(await valider()).toEqual([]);
  });
});
