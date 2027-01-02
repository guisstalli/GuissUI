import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { RefractionApiSchema } from '../../../types/api-schemas';
import { monterFormulaire } from '../../../utils/__tests__/formulaire-examen';
import { mapRefractionApiToForm } from '../../../utils/api-to-form-mappers';
import {
  mapRefractionFormToApi,
  mapVisualAcuityFormToApi,
} from '../../../utils/form-to-api-mappers';
import { afficherErreurs } from '../../../utils/valider-section';
import { RefractionForm } from '../refraction-form';

const QUESTION = 'Nouvelle correction prescrite aujourd’hui ?';

const monter = (
  refraction: Record<string, unknown> = {},
  visualAcuity: Record<string, unknown> = {},
) =>
  monterFormulaire(<RefractionForm namePrefix="refraction" />, {
    refraction,
    visualAcuity,
  });

const repondre = (reponse: 'Oui' | 'Non') =>
  userEvent.click(
    within(screen.getByRole('radiogroup', { name: QUESTION })).getByRole(
      'radio',
      { name: reponse },
    ),
  );

const groupe = (name: string) => screen.getByRole('group', { name });
const champ = (name: string) => screen.getByRole('textbox', { name });

const PRESCRIPTION = {
  correction: true,
  od_sphere_avec_correction: -1.5,
  od_cylinder_avec_correction: -0.5,
  od_axis_avec_correction: 90,
  od_visual_acuity_avec_correction: 8,
  og_sphere_avec_correction: -2,
  og_cylinder_avec_correction: -0.75,
  og_axis_avec_correction: 180,
  og_visual_acuity_avec_correction: 7,
  odg_visual_acuity_avec_correction: 9,
  addition_od: 2,
  addition_og: 2,
};
const ACUITE_PRESCRITE = {
  correction: true,
  avac_od_prescrite: 8,
  avac_og_prescrite: 7,
  avac_odg_prescrite: 9,
};

describe('RefractionForm : la question de la correction', () => {
  it('ne choisit aucune réponse et ne montre pas la prescription', () => {
    monter({ correction: null });

    screen
      .getAllByRole('radio', { name: /^(Oui|Non)$/ })
      .forEach((radio) => expect(radio).not.toBeChecked());
    expect(
      screen.queryByRole('group', { name: 'Correction prescrite' }),
    ).not.toBeInTheDocument();
  });

  it('« Oui » ouvre la prescription, sans rien dire de l’acuité', async () => {
    const { lire } = monter({ correction: null });
    await repondre('Oui');

    expect(groupe('Correction prescrite')).toBeInTheDocument();
    expect(groupe('Acuité avec la nouvelle correction')).toBeInTheDocument();
    expect(lire('refraction.correction')).toBe(true);
    // « Oui » côté acuité fait exiger les trois acuités par l'API.
    expect(lire('visualAcuity.correction')).toBeFalsy();
  });

  it('un seul œil prescrit, en sphère pure, s’enregistre sans rien inventer', async () => {
    const { form, lire } = monter({ correction: null }, { correction: null });
    await repondre('Oui');
    await userEvent.type(champ('Œil droit (OD), sphère prescrite'), '-1,5');
    await userEvent.type(champ('Œil droit (OD), cylindre prescrit'), '0');

    let erreurs: unknown[] = ['non jugé'];
    await act(async () => {
      erreurs = await afficherErreurs(form, ['refraction', 'visualAcuity']);
    });
    expect(erreurs).toEqual([]);
    expect(mapRefractionFormToApi(lire('refraction') as never)).toMatchObject({
      correction_prescrite: true,
      od_s_avec_correction_prescrite: '-1.5',
      od_c_avec_correction_prescrite: '0',
      od_a_avec_correction_prescrite: null,
      og_s_avec_correction_prescrite: null,
      avod_avec_correction_prescrite: null,
    });
    expect(
      mapVisualAcuityFormToApi(lire('visualAcuity') as never).correction,
    ).toBeNull();
  });

  it('« Non » vide toute la prescription, addition comprise', async () => {
    const { lire } = monter(
      { ...PRESCRIPTION, od_sphere: -1.25 },
      { ...ACUITE_PRESCRITE, avsc_od: 4 },
    );
    await repondre('Non');

    for (const cle of Object.keys(PRESCRIPTION)) {
      expect(lire(`refraction.${cle}`)).toBe(
        cle === 'correction' ? false : null,
      );
    }
    for (const cle of Object.keys(ACUITE_PRESCRITE)) {
      expect(lire(`visualAcuity.${cle}`)).toBe(
        cle === 'correction' ? false : null,
      );
    }
    expect(lire('refraction.od_sphere')).toBe(-1.25);
    expect(lire('visualAcuity.avsc_od')).toBe(4);
  });

  it('« Non » ne répond pas à la place de l’acuité, où rien n’était prescrit', async () => {
    const { lire } = monter({ correction: null }, { correction: null });
    await repondre('Non');

    expect(lire('refraction.correction')).toBe(false);
    expect(lire('visualAcuity.correction')).toBeNull();
  });

  it('montre la prescription d’un dossier ancien sans réponse, sans la vider', () => {
    const { lire } = monter({ ...PRESCRIPTION, correction: null });

    expect(champ('Œil droit (OD), sphère prescrite')).toHaveValue('-1,5');
    expect(lire('refraction.correction')).toBeNull();
    expect(lire('refraction.od_sphere_avec_correction')).toBe(-1.5);
  });
});

describe('RefractionForm : acuité avec la nouvelle correction', () => {
  const echelle = (oeil: string) =>
    screen.getByRole('radiogroup', {
      name: `Acuité avec la nouvelle correction, ${oeil}`,
    });

  it('se lit une fois et s’enregistre aux deux endroits de l’API', async () => {
    const { lire } = monter({ correction: null });
    await repondre('Oui');
    await userEvent.click(
      within(echelle('Œil droit (OD)')).getByRole('radio', { name: '9/10' }),
    );

    expect(lire('visualAcuity.avac_od_prescrite')).toBe(9);
    expect(lire('refraction.od_visual_acuity_avec_correction')).toBe(9);
  });

  it('une valeur entre deux lignes se tape aussi, aux deux endroits', async () => {
    const { lire } = monter({ correction: true });
    const carte = screen
      .getAllByRole('textbox', { name: 'Au clavier, ligne lue' })
      .at(-3)!;
    await userEvent.type(carte, '7,5');
    expect(lire('visualAcuity.avac_od_prescrite')).toBe(7.5);
    expect(lire('refraction.od_visual_acuity_avec_correction')).toBe(7.5);
  });

  it('une acuité lue demande les trois, comme l’API ; la retirer n’en demande plus', async () => {
    const { form, lire } = monter({
      correction: true,
      od_sphere_avec_correction: -1,
      od_cylinder_avec_correction: 0,
    });
    const od = () =>
      userEvent.click(
        within(echelle('Œil droit (OD)')).getByRole('radio', { name: '9/10' }),
      );
    const chemins = async () => {
      let lus: string[] = [];
      await act(async () => {
        lus = (await afficherErreurs(form, ['visualAcuity'])).map(
          ({ chemin }) => chemin,
        );
      });
      return lus;
    };
    await od();
    expect(await chemins()).toEqual([
      'visualAcuity.avac_og_prescrite',
      'visualAcuity.avac_odg_prescrite',
    ]);
    expect(
      screen.getAllByText('À compléter : les trois acuités vont ensemble.'),
    ).toHaveLength(2);

    await od();
    expect(lire('visualAcuity.avac_od_prescrite')).toBeNull();
    expect(lire('visualAcuity.correction')).toBeNull();
    expect(await chemins()).toEqual([]);
  });

  it('une ligne choisie sur un dossier ancien sans réponse n’est pas perdue', async () => {
    // L'API vide cette acuité tant que sa réponse n'est pas « oui ».
    const { lire } = monter(
      { ...PRESCRIPTION, correction: null },
      { correction: null },
    );
    await userEvent.click(
      within(echelle('Œil droit (OD)')).getByRole('radio', { name: '9/10' }),
    );

    expect(lire('visualAcuity.avac_od_prescrite')).toBe(9);
    expect(lire('visualAcuity.correction')).toBe(true);
  });

  it('signale une ancienne valeur différente et n’y touche pas', () => {
    const { lire } = monter(PRESCRIPTION, {
      ...ACUITE_PRESCRITE,
      avac_od_prescrite: 6,
    });

    expect(
      screen.getByText(/Enregistrée avec la réfraction : 8\/10/),
    ).toBeInTheDocument();
    expect(lire('visualAcuity.avac_od_prescrite')).toBe(6);
    expect(lire('refraction.od_visual_acuity_avec_correction')).toBe(8);
  });

  it('montre l’acuité manquante même si seule la réfraction la réclame', async () => {
    const { form } = monter({
      ...PRESCRIPTION,
      od_visual_acuity_avec_correction: null,
    });
    await act(async () => {
      await afficherErreurs(form, ['refraction']);
    });

    expect(echelle('Œil droit (OD)')).toBeInvalid();
    expect(
      screen.getByText('À compléter : une correction est prescrite.'),
    ).toBeInTheDocument();
  });
});

describe('RefractionForm : réfraction mesurée', () => {
  it('change le signe d’une sphère sans la retaper', async () => {
    const { lire } = monter({ od_sphere: 2 });
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Changer le signe, Œil droit (OD), sphère',
      }),
    );

    expect(lire('refraction.od_sphere')).toBe(-2);
    expect(champ('Œil droit (OD), sphère')).toHaveValue('-2');
  });

  it('prévient de ce que l’API enregistrera, sans changer la saisie', async () => {
    const { lire } = monter();
    await userEvent.type(champ('Œil droit (OD), cylindre'), '1,5');
    await userEvent.type(champ('Œil gauche (OG), sphère'), '-1,1');

    expect(
      screen.getByText(
        'Sera enregistré −1,50 (le cylindre est toujours négatif).',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Sera arrondi à −1,00.')).toBeInTheDocument();
    expect(lire('refraction.od_cylinder')).toBe(1.5);
    expect(lire('refraction.og_sphere')).toBe(-1.1);
  });

  it('fait vérifier une forte myopie avec 10/10, et un écart entre les yeux', () => {
    monter(
      { od_sphere: -3, od_cylinder: 0, og_sphere: -1, og_cylinder: 0 },
      { avsc_od: 10 },
    );

    expect(
      screen.getByText(/10\/10 sans correction avec une myopie d'au moins 3 D/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Écart de 2 D entre les deux yeux/),
    ).toBeInTheDocument();
  });

  it('place chaque erreur sous son champ', async () => {
    const { form } = monter({ od_sphere: -1, og_sphere: 0, og_cylinder: -1 });
    await act(async () => {
      await afficherErreurs(form, ['refraction']);
    });

    expect(champ('Œil droit (OD), cylindre')).toBeInvalid();
    expect(champ('Œil gauche (OG), axe')).toBeInvalid();
    expect(champ('Œil droit (OD), sphère')).toBeValid();
  });

  it('enregistre l’acuité des deux yeux avec cette réfraction', async () => {
    const { lire } = monter();
    await userEvent.click(
      within(
        screen.getByRole('radiogroup', {
          name: 'Acuité avec cette réfraction, Les deux yeux (ODG)',
        }),
      ).getByRole('radio', { name: '10/10' }),
    );
    expect(lire('refraction.odg_visual_acuity')).toBe(10);
  });
});

describe('RefractionForm : rétinoscopie', () => {
  it('reste repliée tant qu’elle est vide, avec une ligne par condition', async () => {
    const { lire } = monter();
    expect(
      screen.queryByRole('textbox', { name: /focale/ }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Rétinoscopie' }));
    await userEvent.type(champ('Sans cycloplégie, focale H (D)'), '1,5');

    expect(lire('refraction.retino_focale_h')).toBe(1.5);
    expect(lire('refraction.cyclo_focale_h')).toBeUndefined();
  });

  it('est ouverte quand une mesure existe', () => {
    monter({ cyclo_axe: 90 });
    expect(champ('Avec cycloplégie, axe H (°)')).toHaveValue('90');
  });
});

describe('RefractionForm : rouvrir puis enregistrer sans rien changer', () => {
  const nombres = {
    od_s: '-1.25',
    od_c: '-0.50',
    od_a: '92.50',
    og_s: '2.00',
    og_c: '0.00',
    og_a: null,
    avod: '0.50',
    avog: '0.05',
    avodg: '8.00',
    od_s_avec_correction_prescrite: '-1.25',
    od_c_avec_correction_prescrite: null,
    od_a_avec_correction_prescrite: '0.00',
    og_s_avec_correction_prescrite: '0.00',
    og_c_avec_correction_prescrite: null,
    og_a_avec_correction_prescrite: null,
    avod_avec_correction_prescrite: '7.50',
    avog_avec_correction_prescrite: null,
    avodg_avec_correction_prescrite: '10.00',
    addition_od: '4.50',
    addition_og: null,
    retinoscopie_focale_h: '1.50',
    retinoscopie_focale_v: null,
    retinoscopie_axe_h: '0.00',
    retinoscopie_avec_focale_h: null,
    retinoscopie_avec_focale_v: '-2.25',
    retinoscopie_avec_axe_h: null,
    dp: '41.50',
  };

  it.each([true, false, null])(
    'renvoie les valeurs du serveur, correction prescrite = %s',
    (correction_prescrite) => {
      const api = RefractionApiSchema.parse({
        id: 1,
        correction_prescrite,
        cycloplegie: null,
        ...nombres,
      });
      const { form } = monter(mapRefractionApiToForm(api));

      const envoi = mapRefractionFormToApi(
        form.getValues('refraction') as never,
      ) as Record<string, unknown>;
      expect(envoi.correction_prescrite).toBe(correction_prescrite);
      expect(envoi.cycloplegie).toBeNull();
      for (const [cle, valeur] of Object.entries(nombres)) {
        expect([cle, envoi[cle] === null ? null : Number(envoi[cle])]).toEqual([
          cle,
          valeur === null ? null : Number(valeur),
        ]);
      }
    },
  );
});
