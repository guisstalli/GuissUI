/**
 * E2E — Conditional field visibility and enum mapping guards.
 *
 * Verifies:
 * - Enabling a boolean toggle reveals required dependent fields in the UI
 * - Disabling the toggle hides/clears the dependent field
 * - Submitting trigger=true without the dependent value produces a client-side
 *   error (Zod blocks the request — no 400 sent to backend)
 * - Every enum value used by the frontend is accepted by the backend (mapping guard)
 *
 * Auth: tests run as "docteur" (clinical) and "technicien" (technical).
 */
import { test, expect } from '../../fixtures/auth-request';

import {
  createPatientViaApi,
  createAdultExamViaApi,
  createChildPatientViaApi,
  createChildExamViaApi,
} from '../../fixtures/exam-data';

const base = () => process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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

const basculer = (page: import('@playwright/test').Page, plainte: string) =>
  page.getByRole('checkbox', { name: plainte }).click();

// ---------------------------------------------------------------------------
// Plaintes — Diplopie
// ---------------------------------------------------------------------------

test.describe('Champs conditionnels — Diplopie', () => {
  test('activer diplopie → sélecteur de type apparaît', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    await ouvrirEcran(page, exam.id, 'section=clinical&sub=plaintes');

    await basculer(page, 'Diplopie');
    await expect(
      page.getByRole('combobox', { name: /Diplopie, Type/ }),
    ).toBeVisible({ timeout: 5_000 });
  });

  test('désactiver diplopie → sélecteur de type disparaît', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    await ouvrirEcran(page, exam.id, 'section=clinical&sub=plaintes');

    await basculer(page, 'Diplopie');
    await basculer(page, 'Diplopie');

    await expect(
      page.getByRole('combobox', { name: /Diplopie, / }),
    ).toHaveCount(0, { timeout: 3_000 });
  });

  test('soumettre diplopie=true sans type → pas de 400 envoyé au backend', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    const statuses: number[] = [];
    page.on('response', (r) => {
      if (r.url().includes('/add-clinical/')) statuses.push(r.status());
    });

    await ouvrirEcran(page, exam.id, 'section=clinical&sub=plaintes');
    await basculer(page, 'Diplopie');

    await page
      .getByRole('button', { name: 'Enregistrer et continuer' })
      .click();
    await expect(
      page.getByText('Veuillez préciser le type de diplopie').first(),
    ).toBeVisible();

    // Rien n'est parti : l'écran a arrêté l'envoi.
    expect(statuses).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Plaintes — Strabisme
// ---------------------------------------------------------------------------

test.describe('Champs conditionnels — Strabisme', () => {
  test('activer strabisme → sélecteurs œil et type apparaissent', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    await ouvrirEcran(page, exam.id, 'section=clinical&sub=plaintes');

    await basculer(page, 'Strabisme');
    await expect(
      page.getByRole('combobox', { name: /Strabisme, / }),
    ).toHaveCount(2, { timeout: 5_000 });
  });

  test('désactiver strabisme → sélecteurs disparaissent', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    await ouvrirEcran(page, exam.id, 'section=clinical&sub=plaintes');

    await basculer(page, 'Strabisme');
    await basculer(page, 'Strabisme');

    await expect(
      page.getByRole('combobox', { name: /Strabisme, / }),
    ).toHaveCount(0, { timeout: 3_000 });
  });
});

// ---------------------------------------------------------------------------
// Réfraction — correction prescrite
// ---------------------------------------------------------------------------

test.describe('Champs conditionnels — Correction prescrite', () => {
  test('répondre Oui → la prescription apparaît', async ({
    page,
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    await ouvrirEcran(page, exam.id, 'section=technical&sub=refraction');
    await page
      .getByRole('radiogroup', { name: /Nouvelle correction prescrite/ })
      .getByRole('radio', { name: 'Oui' })
      .click();

    await expect(
      page.getByRole('group', { name: 'Correction prescrite' }),
    ).toBeVisible({ timeout: 5_000 });
  });
});

// ---------------------------------------------------------------------------
// Enum mapping guards — direct API calls (no browser needed)
// ---------------------------------------------------------------------------

test.describe('Enum mapping guards — valeurs frontend acceptées par le backend', () => {
  test('diplopie_type: monoculaire / binoculaire → 200', async ({
    apiRequest,
  }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    for (const dtype of ['monoculaire', 'binoculaire']) {
      const res = await apiRequest.patch(
        `${base()}/depistage/examens/adultes/${exam.id}/section/`,
        {
          data: {
            section: 'plaintes',
            data: {
              diplopie: true,
              diplopie_type: dtype,
              strabisme: false,
              nystagmus: false,
              ptosis: false,
            },
          },
        },
      );
      expect(res.status(), `diplopie_type="${dtype}" rejected`).toBe(200);
    }
  });

  test('strabisme_type: convergent / divergent → 200', async ({ apiRequest }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    for (const stype of ['convergent', 'divergent']) {
      const res = await apiRequest.patch(
        `${base()}/depistage/examens/adultes/${exam.id}/section/`,
        {
          data: {
            section: 'plaintes',
            data: {
              strabisme: true,
              strabisme_eye: 'od',
              strabisme_type: stype,
              diplopie: false,
              nystagmus: false,
              ptosis: false,
            },
          },
        },
      );
      expect(res.status(), `strabisme_type="${stype}" rejected`).toBe(200);
    }
  });

  test('strabisme_eye: od / og / odg → 200', async ({ apiRequest }) => {
    const patient = await createPatientViaApi(apiRequest);
    const exam = await createAdultExamViaApi(apiRequest, patient.id);

    for (const eye of ['od', 'og', 'odg']) {
      const res = await apiRequest.patch(
        `${base()}/depistage/examens/adultes/${exam.id}/section/`,
        {
          data: {
            section: 'plaintes',
            data: {
              strabisme: true,
              strabisme_eye: eye,
              strabisme_type: 'convergent',
              diplopie: false,
              nystagmus: false,
              ptosis: false,
            },
          },
        },
      );
      expect(res.status(), `strabisme_eye="${eye}" rejected`).toBe(200);
    }
  });

  test('HirschbergType: orthotropie / exotropie / esotropie → 200', async ({
    apiRequest,
  }) => {
    // vision_binoculaire belongs to ExamenEnfant, not ExamensAdult
    const patient = await createChildPatientViaApi(apiRequest);
    const exam = await createChildExamViaApi(apiRequest, patient.id);

    for (const htype of ['orthotropie', 'exotropie', 'esotropie']) {
      const res = await apiRequest.patch(
        `${base()}/depistage/examens/enfants/${exam.id}/technical/`,
        {
          data: {
            vision_binoculaire: {
              hirschberg_type: htype,
              ...(htype !== 'orthotropie'
                ? { hirschberg_detail: 'bord_pupillaire' }
                : {}),
            },
          },
        },
      );
      expect(res.status(), `hirschberg_type="${htype}" rejected`).toBe(200);
    }
  });

  test('PupillaryReflex: rouge / leucocorie / anormal → 200', async ({
    apiRequest,
  }) => {
    const patient = await createChildPatientViaApi(apiRequest);
    const exam = await createChildExamViaApi(apiRequest, patient.id);

    for (const reflet of ['rouge', 'leucocorie', 'anormal']) {
      const res = await apiRequest.patch(
        `${base()}/depistage/examens/enfants/${exam.id}/technical/`,
        {
          data: {
            vision_binoculaire: {
              reflet_pupillaire: reflet,
              reflet_lateralite: 'odg',
              ...(reflet !== 'rouge'
                ? { reflet_pupillaire_detail: 'Détail test' }
                : {}),
            },
          },
        },
      );
      expect(res.status(), `reflet_pupillaire="${reflet}" rejected`).toBe(200);
    }
  });

  test('CoverType: orthotropie / tropie / phorie → 200', async ({
    apiRequest,
  }) => {
    const patient = await createChildPatientViaApi(apiRequest);
    const exam = await createChildExamViaApi(apiRequest, patient.id);

    for (const ctype of ['orthotropie', 'tropie', 'phorie']) {
      const res = await apiRequest.patch(
        `${base()}/depistage/examens/enfants/${exam.id}/technical/`,
        {
          data: {
            vision_binoculaire: {
              cover_vl_type: ctype,
              ...(ctype !== 'orthotropie' ? { cover_vl_direction: 'eso' } : {}),
              cover_vp_type: 'orthotropie',
            },
          },
        },
      );
      expect(res.status(), `cover_vl_type="${ctype}" rejected`).toBe(200);
    }
  });
});
