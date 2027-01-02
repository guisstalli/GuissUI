import { test, expect } from '../../fixtures/auth-request';

/** Les conducteurs vivent dans Patients : les anciennes adresses y mènent. */
for (const [ancienne, nouvelle] of [
  ['/conducteurs', /\/patients\?type=conducteur$/],
  ['/conducteurs/corbeille', /\/patients\/corbeille$/],
  ['/conducteurs/examens', /\/exams\?type=conducteur$/],
] as const) {
  test(`${ancienne} renvoie vers la liste commune`, async ({ page }) => {
    await page.goto(ancienne);
    await expect(page).toHaveURL(nouvelle, { timeout: 8000 });
  });
}

test('la fiche d’un conducteur montre son permis dans Identité', async ({
  page,
}) => {
  await page.goto('/patients?type=conducteur');
  await page
    .getByRole('link', { name: /^Ouvrir la fiche de/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/patients\/\d+/, { timeout: 8000 });
  await expect(page.getByText('Conducteur', { exact: true })).toBeVisible({
    timeout: 8000,
  });

  await page.getByRole('tab', { name: 'Identité' }).click();
  const conduite = page.getByRole('region', { name: 'Conduite' });
  await expect(conduite.getByText('N° de permis')).toBeVisible({
    timeout: 8000,
  });
  await expect(
    conduite.getByRole('button', { name: 'Retirer le statut' }),
  ).toBeVisible();
});
