import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { monterFormulaire } from '../../../utils/__tests__/formulaire-examen';
import { afficherErreurs } from '../../../utils/valider-section';
import { VisualAcuityForm } from '../visual-acuity-form';

const ouvrir = (valeurs: Record<string, unknown> = {}) =>
  monterFormulaire(<VisualAcuityForm namePrefix="visualAcuity" />, {
    visualAcuity: valeurs,
  });
const echelle = (nom: string) => screen.getByRole('radiogroup', { name: nom });
const SANS_OD = 'Sans lunettes, Œil droit (OD)';
const AVEC_OD = 'Avec ses lunettes actuelles, Œil droit (OD)';
const ligne = (groupe: string, nom: string) =>
  within(echelle(groupe)).getByRole('radio', { name: nom });
const clavier = () =>
  screen.getAllByRole('textbox', { name: 'Au clavier, ligne lue' })[0];

describe('échelle de Monoyer', () => {
  it('rien n’est choisi d’avance ; toucher une ligne la pose, la retoucher la retire', async () => {
    const { lire } = ouvrir();
    within(echelle(SANS_OD))
      .getAllByRole('radio')
      .forEach((r) => expect(r).not.toBeChecked());

    await userEvent.click(ligne(SANS_OD, '8/10'));
    expect(lire('visualAcuity.avsc_od')).toBe(8);
    expect(clavier()).toHaveValue('8');

    await userEvent.click(ligne(SANS_OD, '8/10'));
    expect(lire('visualAcuity.avsc_od')).toBeNull();
    expect(clavier()).toHaveValue('');
  });

  it('se tape au clavier : 1 à 10, et 0,05 pour 1/20', async () => {
    const { lire } = ouvrir();
    await userEvent.type(clavier(), '10');
    expect(lire('visualAcuity.avsc_od')).toBe(10);
    expect(ligne(SANS_OD, '10/10')).toBeChecked();

    await userEvent.clear(clavier());
    expect(lire('visualAcuity.avsc_od')).toBeNull();

    await userEvent.type(clavier(), '0,05');
    expect(lire('visualAcuity.avsc_od')).toBe(0.05);
    expect(screen.getByText('1/20')).toBeVisible();
  });

  it('une frappe non reconnue ne s’affiche pas et se dit', async () => {
    const { lire } = ouvrir();
    await userEvent.type(clavier(), '0,5');
    expect(screen.getByText(/Valeur non reconnue/)).toBeVisible();
    expect(clavier()).toHaveValue('0,');
    await userEvent.tab();
    expect(clavier()).toHaveValue('0');
    expect(lire('visualAcuity.avsc_od')).toBe(0);
  });

  it('une ancienne valeur hors de l’échelle reste affichée et gardée', () => {
    const { lire } = ouvrir({ avsc_od: 2.5 });
    expect(screen.getByText('2,5')).toBeVisible();
    within(echelle(SANS_OD))
      .getAllByRole('radio')
      .forEach((r) => expect(r).not.toBeChecked());
    expect(lire('visualAcuity.avsc_od')).toBe(2.5);
  });
});

describe('stade de basse vision', () => {
  it('apparaît pour un œil à 0, jamais pour les deux yeux, et se vide ensuite', async () => {
    const { lire } = ouvrir();
    expect(screen.queryByText('Stade de basse vision')).not.toBeInTheDocument();
    await userEvent.click(
      ligne(
        'Sans lunettes, Les deux yeux (ODG)',
        'Ne lit pas la plus grosse lettre',
      ),
    );
    expect(screen.queryByText('Stade de basse vision')).not.toBeInTheDocument();

    await userEvent.click(ligne(SANS_OD, 'Ne lit pas la plus grosse lettre'));
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Stade de basse vision' }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'Compte les doigts' }),
    );
    expect(lire('visualAcuity.avsc_od_stade')).toBe('cld');

    await userEvent.click(ligne(SANS_OD, '1/10'));
    expect(lire('visualAcuity.avsc_od_stade')).toBeNull();
  });
});

describe('lunettes', () => {
  const repondre = (nom: string) =>
    userEvent.click(
      within(echelle('Porte déjà des lunettes ?')).getByRole('radio', {
        name: nom,
      }),
    );

  it('sans réponse d’avance ; le groupe n’apparaît que sur « Oui » et se vide ensuite', async () => {
    const { lire } = ouvrir();
    within(echelle('Porte déjà des lunettes ?'))
      .getAllByRole('radio')
      .forEach((r) => expect(r).not.toBeChecked());
    expect(
      screen.queryByText('Avec ses lunettes actuelles'),
    ).not.toBeInTheDocument();

    await repondre('Oui');
    await userEvent.click(ligne(AVEC_OD, '9/10'));
    expect(lire('visualAcuity.avac_od')).toBe(9);

    await repondre('Non');
    expect(lire('visualAcuity.porte_lunettes')).toBe(false);
    expect(lire('visualAcuity.avac_od')).toBeNull();
    expect(
      screen.queryByText('Avec ses lunettes actuelles'),
    ).not.toBeInTheDocument();

    await repondre('Non renseigné');
    expect(lire('visualAcuity.porte_lunettes')).toBeNull();
  });

  it('un examen ancien montre ses acuités avec lunettes même sans réponse', () => {
    ouvrir({ avac_og: 7 });
    expect(
      ligne('Avec ses lunettes actuelles, Œil gauche (OG)', '7/10'),
    ).toBeChecked();
  });

  it('« Oui » sans acuité avec lunettes se signale en rouge', async () => {
    const { form } = ouvrir();
    await repondre('Oui');
    await act(() => afficherErreurs(form, ['visualAcuity']));
    expect(
      await screen.findByText(
        'Avec ses lunettes : saisissez au moins une acuité, ou répondez Non.',
      ),
    ).toBeVisible();
    expect(echelle(AVEC_OD)).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('Parinaud', () => {
  it('se choisit en pastilles, P2,5 et P12 compris, et se retire', async () => {
    const { lire } = ouvrir();
    const od = screen.getByRole('group', {
      name: 'Vision de près, Œil droit (OD)',
    });
    expect(
      within(od)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual([
      'P1,5',
      'P2',
      'P2,5',
      'P3',
      'P4',
      'P5',
      'P6',
      'P8',
      'P10',
      'P12',
      'P14',
    ]);
    const p4 = within(od).getByRole('button', { name: 'P4' });
    await userEvent.click(p4);
    expect(lire('visualAcuity.parinaud_od')).toBe(4);
    await userEvent.click(p4);
    expect(lire('visualAcuity.parinaud_od')).toBeNull();
  });
});

it('ne demande plus la correction prescrite : elle est à la réfraction', () => {
  ouvrir();
  expect(screen.queryByText(/prescrite/i)).not.toBeInTheDocument();
});
