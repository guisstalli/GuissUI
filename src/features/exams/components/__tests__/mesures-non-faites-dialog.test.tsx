/**
 * Tests — MesuresNonFaitesDialog (motif d'une mesure exigée non réalisée)
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { MesuresNonFaitesDialog } from '../mesures-non-faites-dialog';

function rendre(mesures = ['pachymetrie', 'tension']) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <MesuresNonFaitesDialog
      mesures={mesures}
      isPending={false}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  );
  return { onConfirm, onCancel };
}

const finaliser = () =>
  screen.getByRole('button', { name: /finaliser avec ces motifs/i });

describe('MesuresNonFaitesDialog', () => {
  test('liste chaque mesure manquante par son nom', () => {
    rendre();

    expect(screen.getByText('Pachymétrie')).toBeInTheDocument();
    expect(screen.getByText('Tension oculaire')).toBeInTheDocument();
  });

  test('on ne finalise pas tant qu une mesure n a pas de motif', async () => {
    const user = userEvent.setup();
    rendre();
    expect(finaliser()).toBeDisabled();

    const pachy = screen.getByRole('radiogroup', {
      name: /motif — pachymétrie/i,
    });
    await user.click(
      within(pachy).getByRole('radio', { name: /dossier papier/i }),
    );

    // Une seule des deux mesures a un motif.
    expect(finaliser()).toBeDisabled();
  });

  test('envoie le libellé stable « dossier papier » pour le motif prédéfini', async () => {
    const user = userEvent.setup();
    const { onConfirm } = rendre(['pachymetrie']);

    await user.click(screen.getByRole('radio', { name: /dossier papier/i }));
    await user.click(finaliser());

    expect(onConfirm).toHaveBeenCalledWith({
      pachymetrie: 'Non disponible sur le dossier papier',
    });
  });

  test('accepte un motif libre, et refuse un motif libre vide', async () => {
    const user = userEvent.setup();
    const { onConfirm } = rendre(['tension']);

    await user.click(screen.getByRole('radio', { name: /autre motif/i }));
    expect(finaliser()).toBeDisabled();

    await user.type(
      screen.getByRole('textbox', { name: /autre motif — tension oculaire/i }),
      '  matériel en panne ',
    );
    await user.click(finaliser());

    expect(onConfirm).toHaveBeenCalledWith({ tension: 'matériel en panne' });
  });

  test('mélange motif prédéfini et motif libre sur deux mesures', async () => {
    const user = userEvent.setup();
    const { onConfirm } = rendre();

    const pachy = screen.getByRole('radiogroup', {
      name: /motif — pachymétrie/i,
    });
    await user.click(
      within(pachy).getByRole('radio', { name: /dossier papier/i }),
    );
    const tension = screen.getByRole('radiogroup', {
      name: /motif — tension/i,
    });
    await user.click(
      within(tension).getByRole('radio', { name: /autre motif/i }),
    );
    await user.type(
      screen.getByRole('textbox', { name: /autre motif — tension/i }),
      'patient refuse',
    );
    await user.click(finaliser());

    expect(onConfirm).toHaveBeenCalledWith({
      pachymetrie: 'Non disponible sur le dossier papier',
      tension: 'patient refuse',
    });
  });

  test('« Retour à l examen » annule sans rien envoyer', async () => {
    const user = userEvent.setup();
    const { onConfirm, onCancel } = rendre();

    await user.click(
      screen.getByRole('button', { name: /retour à l.examen/i }),
    );

    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
