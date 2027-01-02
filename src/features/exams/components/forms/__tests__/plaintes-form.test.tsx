import { zodResolver } from '@hookform/resolvers/zod';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { describe, it, expect, vi } from 'vitest';

import {
  PlaintesSchema,
  type PlaintesFormValues,
} from '@/features/exams/types/schemas';
import { QueryWrapper } from '@/testing/query-wrapper';

import { PlaintesForm } from '../plaintes-form';

// =============================================================================
// Wrapper qui fournit react-hook-form + zod à PlaintesForm
// =============================================================================

const defaultValues: Partial<PlaintesFormValues> = {
  eye_symptom: [],
  diplopie: false,
  strabisme: false,
  nystagmus: false,
  ptosis: false,
  autre: null,
  diplopie_type: null,
  strabisme_type: null,
  strabisme_eye: null,
  nystagmus_eye: null,
  ptosis_eye: null,
  ptosis_type: null,
};

function PlaintesFormWrapper({
  onSubmit = vi.fn(),
}: {
  onSubmit?: (data: PlaintesFormValues) => void;
}) {
  const form = useForm<PlaintesFormValues>({
    resolver: zodResolver(PlaintesSchema),
    defaultValues,
  });

  return (
    <QueryWrapper>
      <FormProvider {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          data-testid="plaintes-form"
        >
          <PlaintesForm />
          <button type="submit">Soumettre</button>
        </form>
      </FormProvider>
    </QueryWrapper>
  );
}

describe('PlaintesForm', () => {
  // --------------------------------------------------------------------------
  // Eye Symptoms
  // --------------------------------------------------------------------------

  describe('symptômes oculaires', () => {
    it('affiche la grille des symptômes au rendu initial', () => {
      // Arrange
      render(<PlaintesFormWrapper />);

      // Assert
      expect(screen.getByText('Baisse Acuité Visuelle')).toBeInTheDocument();
      expect(screen.getByText('Rougeur')).toBeInTheDocument();
      expect(screen.getByText('Autres')).toBeInTheDocument();
    });

    it("affiche le champ 'Précisez le symptôme' quand AUTRES est coché", async () => {
      // Arrange
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      // Act
      await user.click(screen.getByRole('checkbox', { name: /autres/i }));

      // Assert
      expect(
        await screen.findByPlaceholderText(/décrivez le symptôme/i),
      ).toBeInTheDocument();
    });

    it("masque le champ 'autre' quand AUTRES est décoché", async () => {
      // Arrange
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      // Act - cocher puis décocher
      const autresCheckbox = screen.getByRole('checkbox', { name: /autres/i });
      await user.click(autresCheckbox);
      expect(
        await screen.findByPlaceholderText(/décrivez le symptôme/i),
      ).toBeInTheDocument();
      await user.click(autresCheckbox);

      // Assert
      await waitFor(() => {
        expect(
          screen.queryByPlaceholderText(/décrivez le symptôme/i),
        ).not.toBeInTheDocument();
      });
    });
  });

  // --------------------------------------------------------------------------
  // Diplopie
  // --------------------------------------------------------------------------

  describe('diplopie conditionnel', () => {
    it('affiche le select Type quand le switch Diplopie est activé', async () => {
      // Arrange
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      // Act
      await user.click(screen.getByRole('switch', { name: /diplopie/i }));

      // Assert
      expect(
        await screen.findByRole('combobox', { name: /type/i }),
      ).toBeInTheDocument();
    });

    it('masque le select Type quand le switch Diplopie est désactivé', async () => {
      // Arrange
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      // Act - activer puis désactiver (re-query après chaque clic car le composant est remonté)
      await user.click(screen.getByRole('switch', { name: /diplopie/i }));
      expect(
        await screen.findByRole('combobox', { name: /type/i }),
      ).toBeInTheDocument();

      // Re-query the switch since ConditionalBooleanField remounts on parent re-render
      await user.click(screen.getByRole('switch', { name: /diplopie/i }));

      // Assert — le select Type disparaît après désactivation
      await waitFor(() => {
        expect(
          screen.queryByRole('combobox', { name: /type/i }),
        ).not.toBeInTheDocument();
      });
    });
  });

  // --------------------------------------------------------------------------
  // Strabisme
  // --------------------------------------------------------------------------

  describe('strabisme conditionnel', () => {
    it('affiche Type et Œil concerné quand le switch Strabisme est activé', async () => {
      // Arrange
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      // Act
      await user.click(screen.getByRole('switch', { name: /strabisme/i }));

      // Assert
      const typeSelects = await screen.findAllByRole('combobox', {
        name: /type/i,
      });
      expect(typeSelects.length).toBeGreaterThan(0);
      expect(
        await screen.findByRole('combobox', { name: /œil concerné/i }),
      ).toBeInTheDocument();
    });

    it('masque Type et Œil concerné quand le switch Strabisme est désactivé', async () => {
      // Arrange
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      // Act - re-query le switch car ConditionalBooleanField est remonté après chaque re-render
      await user.click(screen.getByRole('switch', { name: /strabisme/i }));
      expect(
        await screen.findByRole('combobox', { name: /œil concerné/i }),
      ).toBeInTheDocument();
      await user.click(screen.getByRole('switch', { name: /strabisme/i }));

      // Assert
      await waitFor(() => {
        expect(
          screen.queryByRole('combobox', { name: /œil concerné/i }),
        ).not.toBeInTheDocument();
      });
    });
  });

  // --------------------------------------------------------------------------
  // Nystagmus
  // --------------------------------------------------------------------------

  describe('nystagmus conditionnel', () => {
    it('affiche Œil concerné quand le switch Nystagmus est activé', async () => {
      // Arrange
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      // Act
      await user.click(screen.getByRole('switch', { name: /nystagmus/i }));

      // Assert
      expect(
        await screen.findByRole('combobox', { name: /œil concerné/i }),
      ).toBeInTheDocument();
    });

    it('masque Œil concerné quand le switch Nystagmus est désactivé', async () => {
      // Arrange
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      // Act - re-query le switch car ConditionalBooleanField est remonté après chaque re-render
      await user.click(screen.getByRole('switch', { name: /nystagmus/i }));
      expect(
        await screen.findByRole('combobox', { name: /œil concerné/i }),
      ).toBeInTheDocument();
      await user.click(screen.getByRole('switch', { name: /nystagmus/i }));

      // Assert
      await waitFor(() => {
        expect(
          screen.queryByRole('combobox', { name: /œil concerné/i }),
        ).not.toBeInTheDocument();
      });
    });
  });

  // --------------------------------------------------------------------------
  // Ptosis
  // --------------------------------------------------------------------------

  describe('ptosis conditionnel', () => {
    it('affiche Type et Œil concerné quand le switch Ptosis est activé', async () => {
      // Arrange
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      // Act
      await user.click(screen.getByRole('switch', { name: /ptosis/i }));

      // Assert
      expect(
        await screen.findByRole('combobox', { name: /œil concerné/i }),
      ).toBeInTheDocument();
    });

    it('le type de ptosis n apparaît qu avec un ptosis, et est obligatoire (PRE-2)', async () => {
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);
      expect(screen.queryByText(/type de ptosis/i)).not.toBeInTheDocument();

      await user.click(screen.getByRole('switch', { name: /ptosis/i }));

      expect(await screen.findByText(/type de ptosis/i)).toBeInTheDocument();
      expect(screen.queryByText(/facultatif/i)).not.toBeInTheDocument();
    });

    it('propose léger, modéré et sévère (les valeurs que l API accepte)', async () => {
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);
      await user.click(screen.getByRole('switch', { name: /ptosis/i }));

      await user.click(
        await screen.findByRole('combobox', { name: /type de ptosis/i }),
      );

      expect(
        await screen.findByRole('option', { name: 'Léger' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('option', { name: 'Modéré' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('option', { name: 'Sévère' }),
      ).toBeInTheDocument();
    });

    it('PRE-2 : un ptosis sans type ne se soumet pas et dit pourquoi', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      render(<PlaintesFormWrapper onSubmit={onSubmit} />);

      await user.click(
        screen.getByRole('checkbox', { name: /baisse acuité/i }),
      );
      await user.click(screen.getByRole('switch', { name: /ptosis/i }));
      await user.click(
        await screen.findByRole('combobox', { name: /œil concerné/i }),
      );
      await user.click(await screen.findByRole('option', { name: /droit/i }));
      await user.click(screen.getByRole('button', { name: /soumettre/i }));

      expect(
        await screen.findByText(/préciser le type de ptosis/i),
      ).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('un ptosis avec son type se soumet', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      render(<PlaintesFormWrapper onSubmit={onSubmit} />);

      await user.click(
        screen.getByRole('checkbox', { name: /baisse acuité/i }),
      );
      await user.click(screen.getByRole('switch', { name: /ptosis/i }));
      await user.click(
        await screen.findByRole('combobox', { name: /œil concerné/i }),
      );
      await user.click(await screen.findByRole('option', { name: /droit/i }));
      await user.click(
        await screen.findByRole('combobox', { name: /type de ptosis/i }),
      );
      await user.click(await screen.findByRole('option', { name: 'Modéré' }));
      await user.click(screen.getByRole('button', { name: /soumettre/i }));

      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ ptosis: true, ptosis_type: 'modere' }),
          expect.anything(),
        ),
      );
    });

    it('le type de ptosis est vidé quand le ptosis est désactivé', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      render(<PlaintesFormWrapper onSubmit={onSubmit} />);

      await user.click(
        screen.getByRole('checkbox', { name: /baisse acuité/i }),
      );
      await user.click(screen.getByRole('switch', { name: /ptosis/i }));
      await user.click(
        await screen.findByRole('combobox', { name: /type de ptosis/i }),
      );
      await user.click(await screen.findByRole('option', { name: 'Sévère' }));
      await user.click(screen.getByRole('switch', { name: /ptosis/i }));
      await user.click(screen.getByRole('button', { name: /soumettre/i }));

      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ ptosis: false, ptosis_type: null }),
          expect.anything(),
        ),
      );
    });
  });

  // --------------------------------------------------------------------------
  // Validation à la soumission
  // --------------------------------------------------------------------------

  describe('validation à la soumission', () => {
    it('rien de coché est accepté : « pas demandé » n’est pas « aucun »', async () => {
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      for (const case_ of screen.getAllByRole('checkbox')) {
        expect(case_).not.toBeChecked();
      }
      await user.click(screen.getByRole('button', { name: /soumettre/i }));

      expect(
        screen.queryByText(/au moins un symptôme/i),
      ).not.toBeInTheDocument();
    });

    it('affiche une erreur si AUTRES coché mais autre non renseigné', async () => {
      // Arrange
      const user = userEvent.setup();
      render(<PlaintesFormWrapper />);

      // Act
      await user.click(screen.getByRole('checkbox', { name: /autres/i }));
      expect(
        await screen.findByPlaceholderText(/décrivez le symptôme/i),
      ).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /soumettre/i }));

      // Assert
      expect(
        await screen.findByText(/préciser le symptôme/i),
      ).toBeInTheDocument();
    });

    it('affiche une erreur si diplopie=true mais diplopie_type absent', async () => {
      // Arrange
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      render(<PlaintesFormWrapper onSubmit={onSubmit} />);

      // Act
      await user.click(
        screen.getByRole('checkbox', { name: /baisse acuité/i }),
      );
      await user.click(screen.getByRole('switch', { name: /diplopie/i }));
      await user.click(screen.getByRole('button', { name: /soumettre/i }));

      // Assert
      expect(await screen.findByText(/type de diplopie/i)).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('appelle onSubmit avec les données correctes quand le formulaire est valide', async () => {
      // Arrange
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      render(<PlaintesFormWrapper onSubmit={onSubmit} />);

      // Act
      await user.click(
        screen.getByRole('checkbox', { name: /baisse acuité/i }),
      );
      await user.click(screen.getByRole('button', { name: /soumettre/i }));

      // Assert
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            eye_symptom: ['BAV'],
            diplopie: false,
            strabisme: false,
            nystagmus: false,
            ptosis: false,
          }),
          expect.anything(),
        );
      });
    });
  });
});

// =============================================================================
// Exclusivité de « Aucun »
// =============================================================================
//
// « Aucun » était une case comme les autres : cocher un symptôme ET « aucun
// symptôme » décrivait un état impossible, que rien n'empêchait et qui partait
// tel quel en base. Le formulaire sert les panneaux adulte ET enfant.

describe('PlaintesForm — exclusivité de « Aucun »', () => {
  /** Rend le formulaire et expose les symptômes cochés à chaque instant. */
  function monterFormulaire() {
    const suivi = { symptomes: [] as string[] };

    function Suivi() {
      const form = useForm<PlaintesFormValues>({
        resolver: zodResolver(PlaintesSchema),
        defaultValues,
      });
      suivi.symptomes = (form.watch('eye_symptom') as string[]) ?? [];
      return (
        <FormProvider {...form}>
          <PlaintesForm />
        </FormProvider>
      );
    }

    render(<Suivi />);
    return suivi;
  }

  const cocher = async (libelle: string) => {
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: libelle }));
  };

  it('cocher un symptôme retire « Aucun »', async () => {
    const suivi = monterFormulaire();

    await cocher('Aucun');
    expect(suivi.symptomes).toEqual(['AUCUN']);

    await cocher('Rougeur');

    expect(suivi.symptomes).not.toContain('AUCUN');
    expect(suivi.symptomes).toContain('ROUGEUR');
  });

  it('cocher « Aucun » efface les symptômes déjà sélectionnés', async () => {
    // Sens inverse : corriger d'un seul côté laisserait l'état incohérent
    // atteignable par l'autre.
    const suivi = monterFormulaire();

    await cocher('Rougeur');
    await cocher('Douleur');
    expect(suivi.symptomes).toHaveLength(2);

    await cocher('Aucun');

    expect(suivi.symptomes).toEqual(['AUCUN']);
  });

  it('plusieurs symptômes réels restent cumulables', async () => {
    // L'exclusivité ne concerne QUE « Aucun ».
    const suivi = monterFormulaire();

    await cocher('Rougeur');
    await cocher('Douleur');

    expect(suivi.symptomes).toContain('ROUGEUR');
    expect(suivi.symptomes).toContain('DOULEUR');
  });

  it('décocher un symptôme ne rétablit pas « Aucun »', async () => {
    // Une liste vide n'est pas « aucun symptôme constaté » : c'est une saisie
    // non faite. Les deux ne se valent pas cliniquement.
    const suivi = monterFormulaire();

    await cocher('Rougeur');
    await cocher('Rougeur');

    expect(suivi.symptomes).toEqual([]);
  });
});
