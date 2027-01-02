import { zodResolver } from '@hookform/resolvers/zod';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import {
  ClinicalCheckChildSchema,
  VisionBinoculaireSchema,
} from '@/features/exams/types/schemas';
import { QueryWrapper } from '@/testing/query-wrapper';

import { CliniqueEnfantForm } from '../clinique-enfant-form';

const VIDE = {
  visionBinoculaire: {
    hirschberg_type: null,
    hirschberg_detail: null,
    stereoscopy_lang: null,
    pupillary_reflex: null,
    pupillary_reflex_laterality: null,
    pupillary_reflex_detail: null,
    cover_test_vl_type: null,
    cover_test_vl_direction: null,
    cover_test_vp_type: null,
    cover_test_vp_direction: null,
  },
  clinicalCheck: {
    reflet_pupillaire: null,
    reflet_pupillaire_detail: null,
    fond_oeil: null,
    fo_detail: null,
  },
};
const Schema = z.object({
  visionBinoculaire: VisionBinoculaireSchema,
  clinicalCheck: ClinicalCheckChildSchema,
});

function ouvrir(
  vision: Partial<Record<string, string | null>> = {},
  ancien: Partial<Record<string, string | null>> = {},
) {
  const onSubmit = vi.fn();
  const depart = {
    visionBinoculaire: { ...VIDE.visionBinoculaire, ...vision },
    clinicalCheck: { ...VIDE.clinicalCheck, ...ancien },
  };
  function Cadre() {
    const form = useForm({
      resolver: zodResolver(Schema),
      defaultValues: depart as never,
    });
    return (
      <QueryWrapper>
        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit((v) => onSubmit(v))}>
            <CliniqueEnfantForm />
            <button type="submit">Soumettre</button>
          </form>
        </FormProvider>
      </QueryWrapper>
    );
  }
  render(<Cadre />);
  return {
    depart,
    onSubmit,
    envoyer: async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Soumettre' }));
      return onSubmit.mock.calls.at(-1)?.[0];
    },
  };
}

const repondre = (question: string, reponse: string) =>
  userEvent.click(
    within(screen.getByRole('radiogroup', { name: question })).getByRole(
      'radio',
      { name: reponse },
    ),
  );
const choisir = async (liste: RegExp, option: string) => {
  await userEvent.click(screen.getByRole('combobox', { name: liste }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
};

describe('clinique de l’enfant, sur une page', () => {
  it('aucune réponse choisie d’avance, et rien ne change sans y toucher', async () => {
    const { depart, envoyer } = ouvrir();
    screen
      .getAllByRole('radio')
      .forEach((radio) => expect(radio).not.toBeChecked());
    expect(await envoyer()).toEqual(depart);
  });

  it('rouvrir un dossier rempli puis l’enregistrer rend les mêmes valeurs', async () => {
    const { depart, envoyer } = ouvrir(
      {
        hirschberg_type: 'esotropie',
        hirschberg_detail: 'iris',
        stereoscopy_lang: 'echoue',
        pupillary_reflex: 'leucocorie',
        pupillary_reflex_laterality: 'od',
        pupillary_reflex_detail: 'Reflet blanc',
        cover_test_vl_type: 'tropie',
        cover_test_vl_direction: 'eso',
      },
      {
        reflet_pupillaire: 'anormal',
        reflet_pupillaire_detail: 'Ancien texte',
        fond_oeil: 'anormal',
        fo_detail: 'OD pâle',
      },
    );
    expect(await envoyer()).toEqual(depart);
  });

  it('le reflet se saisit une fois et remplit les deux champs de l’API', async () => {
    const { envoyer } = ouvrir();
    await repondre('Reflet pupillaire', 'Leucocorie');
    expect(
      screen.getByText(
        'Leucocorie : signalée en rouge en tête de la conclusion.',
      ),
    ).toBeInTheDocument();
    await choisir(/Latéralité/, 'Œil gauche');
    await userEvent.type(
      screen.getByRole('textbox', { name: /Précision/ }),
      'Reflet blanc',
    );
    expect(await envoyer()).toEqual({
      visionBinoculaire: {
        ...VIDE.visionBinoculaire,
        pupillary_reflex: 'leucocorie',
        pupillary_reflex_laterality: 'og',
        pupillary_reflex_detail: 'Reflet blanc',
      },
      clinicalCheck: {
        ...VIDE.clinicalCheck,
        reflet_pupillaire: 'anormal',
        reflet_pupillaire_detail: 'Reflet blanc',
      },
    });
  });

  it('reflet rouge : normal dans les deux champs, sans rien demander de plus', async () => {
    const { envoyer } = ouvrir(
      {
        pupillary_reflex: 'anormal',
        pupillary_reflex_laterality: 'od',
        pupillary_reflex_detail: 'Terne',
      },
      { reflet_pupillaire: 'anormal', reflet_pupillaire_detail: 'Terne' },
    );
    await repondre('Reflet pupillaire', 'Rouge (normal)');
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(await envoyer()).toEqual({
      visionBinoculaire: {
        ...VIDE.visionBinoculaire,
        pupillary_reflex: 'rouge',
      },
      clinicalCheck: { ...VIDE.clinicalCheck, reflet_pupillaire: 'normal' },
    });
  });

  it('effacer un reflet le retire des deux champs', async () => {
    const { envoyer } = ouvrir(
      { pupillary_reflex: 'rouge' },
      { reflet_pupillaire: 'normal' },
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Effacer : Reflet pupillaire' }),
    );
    expect(await envoyer()).toEqual(VIDE);
  });

  it('dit qu’un ancien reflet contredit celui d’aujourd’hui', () => {
    ouvrir(
      { pupillary_reflex: 'rouge' },
      { reflet_pupillaire: 'anormal', reflet_pupillaire_detail: 'Terne' },
    );
    expect(
      screen.getByText(/note ce reflet « Anormal » \(Terne\)/),
    ).toBeInTheDocument();
  });

  it.each([
    ['Hirschberg', 'Ésotropie', /Détail/, 'Détail requis'],
    ['Cover test de loin', 'Tropie', /Direction/, 'Direction requise'],
    ['Cover test de près', 'Phorie', /Direction/, 'Direction requise'],
  ])(
    '%s anormal : précision exigée, vidée si l’on revient à Orthotropie',
    async (test, reponse, liste, erreur) => {
      const { envoyer } = ouvrir();
      await repondre(test, reponse);
      expect(await envoyer()).toBeUndefined();
      expect(screen.getByText(new RegExp(erreur))).toBeInTheDocument();
      await userEvent.click(screen.getByRole('combobox', { name: liste }));
      await userEvent.click((await screen.findAllByRole('option'))[0]);
      await repondre(test, 'Orthotropie');
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
      const { visionBinoculaire } = await envoyer();
      expect(Object.values(visionBinoculaire).filter(Boolean)).toEqual([
        'orthotropie',
      ]);
    },
  );

  it.each([
    ['Latéralité', /Latéralité requise/],
    ['Précision', /Précisez l'anomalie du reflet/],
  ])('reflet anormal sans %s : refusé', async (_, message) => {
    const { envoyer } = ouvrir();
    await repondre('Reflet pupillaire', 'Anormal');
    expect(await envoyer()).toBeUndefined();
    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it('fond d’œil : un seul pour les deux yeux, précision si anormal', async () => {
    const { envoyer } = ouvrir();
    await repondre('Les deux yeux', 'Anormal');
    await userEvent.type(
      screen.getByRole('textbox', { name: /Précision/ }),
      'OG : pâleur',
    );
    expect(await envoyer()).toMatchObject({
      clinicalCheck: { fond_oeil: 'anormal', fo_detail: 'OG : pâleur' },
    });
    await repondre('Les deux yeux', 'Normal');
    expect(await envoyer()).toMatchObject({
      clinicalCheck: { fond_oeil: 'normal', fo_detail: null },
    });
  });
});
