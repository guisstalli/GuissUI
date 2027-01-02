import { test, expect } from '../../fixtures/auth-request';

/** Une seule liste : adultes, enfants et conducteurs, filtrée par les tuiles. */
test.beforeEach(async ({ page }) => {
  await page.goto('/patients');
  await expect(
    page.getByRole('group', { name: 'Type de patient' }),
  ).toBeVisible({ timeout: 8000 });
});

test('s’ouvre sur les adultes, avec au moins une fiche', async ({ page }) => {
  await expect(
    page.getByRole('button', { name: /Adultes/ }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('table tbody tr').first()).toBeVisible({
    timeout: 8000,
  });
});

for (const [tuile, type, adresse] of [
  ['Enfants', 'Enfant', /type=enfant/],
  ['Conducteurs', 'Conducteur', /type=conducteur/],
] as const) {
  test(`la tuile ${tuile} filtre la liste`, async ({ page }) => {
    await page.getByRole('button', { name: new RegExp(tuile) }).click();
    await expect(page).toHaveURL(adresse);
    await expect(
      page.locator('table').getByText(type, { exact: true }).first(),
    ).toBeVisible({ timeout: 8000 });
  });
}

test('la recherche porte sur tous les types', async ({ page }) => {
  const nom = await page
    .locator('table a[href^="/patients/"]')
    .first()
    .innerText();
  const mot = nom.trim().split(/\s+/).pop() ?? nom;
  await page.getByRole('searchbox', { name: 'Nom ou téléphone' }).fill(mot);
  await expect(
    page.getByRole('button', { name: /Adultes/ }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(
    page.locator('table').getByText(new RegExp(mot, 'i')).first(),
  ).toBeVisible({ timeout: 8000 });
});

test('« Ouvrir » mène à la fiche, sur l’onglet Examens', async ({ page }) => {
  await page
    .getByRole('link', { name: /^Ouvrir la fiche de/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/patients\/\d+/, { timeout: 8000 });
  await expect(page.getByRole('tab', { name: 'Examens' })).toHaveAttribute(
    'aria-selected',
    'true',
    { timeout: 8000 },
  );
  await expect(page.getByRole('tab', { name: 'Identité' })).toBeVisible();
});

test('la page reste cliquable après la fermeture de « Nouveau patient »', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Nouveau patient' }).click();
  const fenetre = page.getByRole('dialog', { name: 'Nouveau patient' });
  await expect(fenetre).toBeVisible();
  await fenetre.getByRole('button', { name: 'Fermer' }).click();
  await expect(fenetre).toBeHidden();
  await page.getByRole('button', { name: /Enfants/ }).click();
  await expect(page).toHaveURL(/type=enfant/);
});
