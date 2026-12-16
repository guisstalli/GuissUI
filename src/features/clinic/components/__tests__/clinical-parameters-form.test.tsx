import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, test } from 'vitest';

import { mockClinicSettings } from '@/testing/mocks/handlers/clinic';
import { rtlRender, screen } from '@/testing/test-utils';

import { ClinicSettingsSchema } from '../../types/schemas';
import { ClinicalParametersForm } from '../clinical-parameters-form';

// Lot 4 du plan : paramètres cliniques administrables (LogMAR du 0, âges, ruptures).

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return rtlRender(
    <QueryClientProvider client={queryClient}>
      <ClinicalParametersForm settings={mockClinicSettings} />
    </QueryClientProvider>,
  );
}

describe('Paramètres cliniques administrables', () => {
  test('affiche les valeurs enregistrées', () => {
    renderForm();
    expect(screen.getByLabelText('LogMAR d’une acuité de 0')).toHaveValue(1.9);
    expect(screen.getByLabelText('Âge du formulaire adulte')).toHaveValue(16);
    expect(screen.getByLabelText('Âge minimal du permis')).toHaveValue(18);
    expect(
      screen.getByLabelText('Ruptures : taille de la fenêtre'),
    ).toHaveValue(30);
  });

  test('accepte un LogMAR du 0 vide (null) renvoyé par l’API', () => {
    const parsed = ClinicSettingsSchema.safeParse({
      ...mockClinicSettings,
      logmar_zero_value: null,
    });
    expect(parsed.success).toBe(true);
  });

  test('affiche un champ vide quand le LogMAR du 0 n’est pas réglé', () => {
    rtlRender(
      <QueryClientProvider client={new QueryClient()}>
        <ClinicalParametersForm
          settings={{ ...mockClinicSettings, logmar_zero_value: null }}
        />
      </QueryClientProvider>,
    );
    expect(screen.getByLabelText('LogMAR d’une acuité de 0')).toHaveValue(null);
  });
});
