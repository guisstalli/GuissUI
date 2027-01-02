import { test, expect } from '../fixtures/auth-request';

test('page profil accessible', async ({ page }) => {
  await page.goto('/profil');
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/profil/, { timeout: 8000 });
});

test("page profil affiche nom et email de l'utilisateur", async ({ page }) => {
  await page.goto('/profil');
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(/@guiss\.sn|guiss/i).first()).toBeVisible({
    timeout: 8000,
  });
});

test("page profil affiche le rôle de l'utilisateur", async ({ page }) => {
  await page.goto('/profil');
  await page.waitForLoadState('networkidle');
  await expect(
    page.getByText(/accueil|administrateur|médecin|technicien/i).first(),
  ).toBeVisible({ timeout: 8000 });
});

test('page profil montre les droits, sans identité à modifier', async ({
  page,
}) => {
  await page.goto('/profil');
  await expect(page.getByRole('region', { name: 'Mes droits' })).toContainText(
    'Réglages',
    { timeout: 8000 },
  );
  await expect(page.getByLabel(/prénom/i)).toHaveCount(0);
});

test('fermer toutes ses sessions demande une confirmation', async ({
  page,
}) => {
  await page.goto('/profil');
  await page
    .getByRole('button', { name: 'Déconnecter tous mes appareils' })
    .click({ timeout: 8000 });
  await expect(page.getByText('Fermer toutes vos sessions ?')).toBeVisible();
  await page.getByRole('button', { name: 'Non' }).click();
  await expect(page).toHaveURL(/profil/);
});
