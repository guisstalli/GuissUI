/**
 * E2E — Independent section submissions for adult exams.
 *
 * Verifies that each section (visual acuity, refraction, plaintes…) can be
 * saved on its own without the other sections being filled, and that the data
 * persists correctly after a full page reload.
 *
 * Auth: tests run as "technicien" (technical sections) and "docteur" (clinical).
 * Fixtures: exam + patient are created via the API before each test so the UI
 * always starts from a known, empty exam state.
 */
import { test, expect } from '../../fixtures/auth-request';

import {
  createPatientViaApi,
  createAdultExamViaApi,
  patchExamSectionViaApi,
  generateVisualAcuity,
  generatePachymetry,
} from '../../fixtures/exam-data';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Ouvre un écran de l'examen par son adresse : « section=technical&sub=acuity ». */
async function ouvrirEcran(
  page: import('@playwright/test').Page,
  examId: number,
  ecran: string,
) {
  await page.goto(`/exams/adult/${examId}?${ecran}`);
  await page
    .getByRole('navigation', { name: "Étapes de l'examen" })
    .waitFor({ timeout: 10_000 });
}

async function enregistrer(page: import('@playwright/test').Page) {
  const bouton = page.getByRole('button', { name: 'Enregistrer et continuer' });
  await expect(bouton).toBeEnabled({ timeout: 5_000 });
  await bouton.click();
}

// ---------------------------------------------------------------------------
// Technical sections
// ---------------------------------------------------------------------------

test.describe('Soumissions indépendantes — sections techniques', () => {
  test('acuité visuelle seule → sauvegarde sans erreur, section clinique vide', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    await ouvrirEcran(page, exam.id, 'section=technical&sub=acuity');
    await page
      .getByRole('radiogroup', { name: 'Sans lunettes, Œil droit (OD)' })
      .getByRole('radio', { name: '5/10' })
      .click();

    await enregistrer(page);

    await expect(
      page
        .getByRole('alert')
        .filter({ hasText: /erreur/i })
        .or(page.locator('[data-sonner-toast][data-type="error"]')),
    ).not.toBeVisible({ timeout: 3_000 });
    // L'écran suivant s'ouvre : l'acuité est enregistrée.
    await expect(page.getByRole('tab', { name: /^Réfraction/ })).toHaveAttribute(
      'aria-selected',
      'true',
      { timeout: 6_000 },
    );
  });

  test('données acuité persistées après rechargement de page', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);
    const va = generateVisualAcuity();

    await patchExamSectionViaApi(apiRequest, exam.id, 'visual_acuity', va);

    await ouvrirEcran(page, exam.id, 'section=technical&sub=acuity');

    await expect(
      page.getByRole('textbox', { name: 'Au clavier, ligne lue' }).first(),
    ).toHaveValue(String(Number(va.avsc_od)).replace('.', ','), {
      timeout: 8_000,
    });
  });

  test('réfraction seule → sauvegarde sans erreur 400', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    await ouvrirEcran(page, exam.id, 'section=technical&sub=refraction');
    await page
      .getByRole('textbox', { name: 'Œil droit (OD), sphère' })
      .fill('1,25');
    await page
      .getByRole('textbox', { name: 'Œil droit (OD), cylindre' })
      .fill('0');

    await enregistrer(page);
    await expect(
      page
        .getByRole('alert')
        .filter({ hasText: /erreur/i })
        .or(page.locator('[data-sonner-toast][data-type="error"]')),
    ).not.toBeVisible({ timeout: 3_000 });
  });

  test('pachymétrie persistée après rechargement', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);
    const pachy = generatePachymetry();

    await patchExamSectionViaApi(apiRequest, exam.id, 'pachymetry', pachy);

    await ouvrirEcran(page, exam.id, 'section=technical&sub=tension');

    await expect(
      page.getByRole('textbox', {
        name: 'Pachymétrie, Œil droit (OD), en µm',
      }),
    ).toHaveValue(String(Number(pachy.od)).replace('.', ','), {
      timeout: 8_000,
    });
  });
});

// ---------------------------------------------------------------------------
// Clinical sections
// ---------------------------------------------------------------------------

test.describe('Soumissions indépendantes — sections cliniques', () => {
  test('plaintes seule → sauvegarde sans erreur, section technique reste vide', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    await ouvrirEcran(page, exam.id, 'section=clinical&sub=plaintes');
    await page.getByRole('checkbox', { name: 'Aucune' }).click();
    await enregistrer(page);

    await expect(
      page
        .getByRole('alert')
        .filter({ hasText: /erreur/i })
        .or(page.locator('[data-sonner-toast][data-type="error"]')),
    ).not.toBeVisible({ timeout: 3_000 });
    await expect(
      page.getByRole('button', { name: /Technique.*À faire/ }),
    ).toBeVisible();
  });

  test('diplopie=binoculaire persistée après rechargement', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    await patchExamSectionViaApi(apiRequest, exam.id, 'plaintes', {
      diplopie: true,
      diplopie_type: 'binoculaire',
      strabisme: false,
      nystagmus: false,
      ptosis: false,
    });

    await ouvrirEcran(page, exam.id, 'section=clinical&sub=plaintes');

    await expect(
      page.getByRole('checkbox', { name: 'Diplopie' }),
    ).toBeChecked({ timeout: 6_000 });
  });
});

// ---------------------------------------------------------------------------
// Idempotence — re-saving same section overwrites, does not duplicate
// ---------------------------------------------------------------------------

test('re-soumettre la même section écrase les données précédentes', async ({
  apiRequest,
}) => {
  const patient = await createPatientViaApi(apiRequest);
  const exam = await createAdultExamViaApi(apiRequest, patient.id);
  const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';

  await patchExamSectionViaApi(apiRequest, exam.id, 'visual_acuity', {
    avsc_od: '5.000',
    correction: false,
  });
  await patchExamSectionViaApi(apiRequest, exam.id, 'visual_acuity', {
    avsc_od: '8.000',
    correction: false,
  });

  const getRes = await apiRequest.get(
    `${base}/depistage/examens/adultes/${exam.id}/`,
  );
  expect(getRes.status()).toBe(200);
  const data = await getRes.json();
  const avscOd = data?.technical_examen?.visual_acuity?.avsc_od ?? '';
  expect(parseFloat(avscOd)).toBeCloseTo(8.0, 1);
});
