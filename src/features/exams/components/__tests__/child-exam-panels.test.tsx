import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { describe, expect, test, vi } from 'vitest';

import { QueryWrapper } from '@/testing/query-wrapper';

import { ChildExamClinicalPanel } from '../child-exam-clinical-panel';
import { ChildExamComplementaryPanel } from '../child-exam-complementary-panel';
import { ChildExamTechnicalPanel } from '../child-exam-technical-panel';

// Les formulaires ont leurs propres tests : ici, l'enchaînement et les droits.
vi.mock('../forms/visual-acuity-form', () => ({
  VisualAcuityForm: () => <input aria-label="Acuité" />,
}));
vi.mock('../forms/refraction-form', () => ({
  RefractionForm: () => <input aria-label="Sphère" />,
}));
vi.mock('../forms/ocular-tension-form', () => ({
  OcularTensionForm: () => <input aria-label="Tension" />,
}));
vi.mock('../forms/pachymetry-form', () => ({ PachymetryForm: () => null }));
vi.mock('../forms/plaintes-form', () => ({ PlaintesForm: () => null }));

function Cadre({ children }: { children: React.ReactNode }) {
  const form = useForm({
    defaultValues: {
      visionBinoculaire: {},
      clinicalCheck: {},
      perimetry: {
        pbo: [],
        score_esternmen: 4,
        examens_additionnels: [
          {
            titre: 'OCT maculaire',
            type_valeur: 'text',
            value: 'Fovéa normale',
            options: [],
          },
          {
            titre: 'Vision des couleurs',
            type_valeur: 'text',
            value: 'Ishihara réussi',
            options: [],
          },
        ],
      },
    },
  });
  return (
    <QueryWrapper>
      <FormProvider {...form}>{children}</FormProvider>
    </QueryWrapper>
  );
}

const bouton = (nom: string) => screen.getByRole('button', { name: nom });

describe('mesures techniques de l’enfant', () => {
  const rendre = (
    props: Partial<ComponentProps<typeof ChildExamTechnicalPanel>> = {},
  ) => {
    const espions = {
      setTechnicalSubsection: vi.fn(),
      handleSaveTechnical: vi.fn(async () => true),
      onContinuer: vi.fn(),
    };
    render(
      <ChildExamTechnicalPanel
        technicalSubsection="acuity"
        faits={{ acuity: true, refraction: false, tension: false }}
        alertes={[]}
        lecture={false}
        isSaving={false}
        {...espions}
        {...props}
      />,
      { wrapper: Cadre },
    );
    return espions;
  };

  test('un onglet enregistré porte « fait »', () => {
    rendre();
    expect(
      screen.getByRole('tab', { name: 'Acuité visuelle fait' }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Réfraction' })).toBeInTheDocument();
  });

  test('« Enregistrer et continuer » passe à l’onglet suivant', async () => {
    const espions = rendre();
    await userEvent.click(bouton('Enregistrer et continuer'));
    expect(espions.handleSaveTechnical).toHaveBeenCalled();
    expect(espions.setTechnicalSubsection).toHaveBeenCalledWith('refraction');
    expect(espions.onContinuer).not.toHaveBeenCalled();
  });

  test('après le dernier onglet, l’étape suivante', async () => {
    const espions = rendre({ technicalSubsection: 'tension' });
    await userEvent.click(bouton('Enregistrer et continuer'));
    expect(espions.onContinuer).toHaveBeenCalled();
  });

  test('un enregistrement refusé ne fait pas avancer', async () => {
    const espions = rendre({ handleSaveTechnical: vi.fn(async () => false) });
    await userEvent.click(bouton('Enregistrer et continuer'));
    expect(espions.setTechnicalSubsection).not.toHaveBeenCalled();
  });

  test('en lecture, on parcourt sans rien enregistrer', async () => {
    const espions = rendre({ lecture: true });
    expect(screen.getByLabelText('Acuité')).toBeDisabled();
    await userEvent.click(bouton('Étape suivante'));
    expect(espions.handleSaveTechnical).not.toHaveBeenCalled();
    expect(espions.setTechnicalSubsection).toHaveBeenCalledWith('refraction');
  });

  test('chaque alerte de l’API s’affiche sur l’onglet à reprendre', () => {
    const alertes = [
      {
        code: 'tension_a_confirmer',
        oeil: 'od',
        message: 'Reprenez la mesure.',
      },
      { code: 'anisometropie', oeil: 'les_deux', message: 'Écart de 2 D.' },
      { code: 'inconnue', oeil: 'od', message: 'À vérifier.' },
    ];
    rendre({ technicalSubsection: 'tension', alertes });
    expect(screen.getByText('Reprenez la mesure.')).toBeInTheDocument();
    expect(screen.queryByText('Écart de 2 D.')).not.toBeInTheDocument();
  });

  test('une alerte inconnue n’est pas perdue', () => {
    rendre({ alertes: [{ code: 'nouvelle', message: 'À vérifier.' }] });
    expect(screen.getByText('À vérifier.')).toBeInTheDocument();
  });
});

describe('clinique de l’enfant', () => {
  const rendre = (dernier: boolean, lecture = false) => {
    const onContinuer = vi.fn();
    render(
      <ChildExamClinicalPanel
        lecture={lecture}
        isSaving={false}
        handleSaveClinical={async () => true}
        dernier={dernier}
        onContinuer={onContinuer}
      />,
      { wrapper: Cadre },
    );
    return onContinuer;
  };

  test('le technicien finit ici', async () => {
    const onContinuer = rendre(true);
    await userEvent.click(bouton('Enregistrer et patient suivant'));
    expect(onContinuer).toHaveBeenCalled();
  });

  test('plus d’interrupteur qui efface le volet clinique', () => {
    rendre(false);
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(bouton('Enregistrer et continuer')).toBeEnabled();
  });

  test('en lecture, aucune réponse ne se change', () => {
    rendre(false, true);
    screen
      .getAllByRole('radio')
      .forEach((radio) => expect(radio).toBeDisabled());
  });
});

test('pièces jointes : rien à enregistrer, on passe à la conclusion', async () => {
  const handleSaveComplementary = vi.fn(async () => true);
  const onContinuer = vi.fn();
  render(
    <ChildExamComplementaryPanel
      complementarySubsection="attachments"
      setComplementarySubsection={vi.fn()}
      faits={undefined}
      lecture={false}
      isSaving={false}
      handleSaveComplementary={handleSaveComplementary}
      ouvrirClinique={vi.fn()}
      onContinuer={onContinuer}
    />,
    { wrapper: Cadre },
  );
  await userEvent.click(bouton('Étape suivante'));
  expect(onContinuer).toHaveBeenCalled();
  expect(handleSaveComplementary).not.toHaveBeenCalled();
});

test('examen terminé : champ visuel, OCT et autre examen se lisent sans se changer', async () => {
  render(
    <ChildExamComplementaryPanel
      complementarySubsection="perimetry"
      setComplementarySubsection={vi.fn()}
      faits={undefined}
      lecture
      isSaving={false}
      handleSaveComplementary={vi.fn(async () => true)}
      ouvrirClinique={vi.fn()}
      onContinuer={vi.fn()}
    />,
    { wrapper: Cadre },
  );
  const cartes = screen.getAllByRole('button', { name: /Renseigné/ });
  expect(cartes).toHaveLength(3);
  for (const carte of cartes) await userEvent.click(carte);

  for (const valeur of ['4', 'Fovéa normale', 'Ishihara réussi']) {
    expect(screen.getByDisplayValue(valeur)).toBeDisabled();
  }
});
