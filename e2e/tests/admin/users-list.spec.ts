import type { Page } from '@playwright/test';

import { test, expect } from '../../fixtures/auth-request';

const ouvrir = async (page: Page) => {
  await page.goto('/admin/utilisateurs');
  await expect(
    page.getByRole('list', { name: 'Comptes' }).getByRole('listitem').first(),
  ).toBeVisible({ timeout: 15000 });
};

test('ADMIN voit la liste des utilisateurs', async ({ page }) => {
  await ouvrir(page);
  await expect(page).toHaveURL(/admin\/utilisateurs/);
  await expect(page.getByText(/@guiss\.sn/i).first()).toBeVisible();
});

test('filtre par rôle', async ({ page }) => {
  await ouvrir(page);
  const comptes = page.getByRole('list', { name: 'Comptes' });
  await page.getByLabel('Filtrer par rôle').selectOption('Administrateur');
  await expect(comptes.getByText('Administrateur').first()).toBeVisible();
  await expect(comptes.getByText('Technicien')).toHaveCount(0);
});

test('« Désactiver » pose la question dans la ligne', async ({ page }) => {
  await ouvrir(page);
  await page
    .getByRole('button', { name: /^Désactiver le compte de/ })
    .first()
    .click();
  await expect(page.getByText('Désactiver ce compte ?')).toBeVisible();
  await page.getByRole('button', { name: 'Non, garder' }).click();
  await expect(page.getByText('Désactiver ce compte ?')).toBeHidden();
});

test('« Créer un compte » : aucun rôle choisi d’avance', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Créer un compte' }).click();
  const fenetre = page.getByRole('dialog', { name: 'Créer un compte' });
  await expect(fenetre.getByLabel(/^Rôle/)).toHaveValue('');
  await expect(
    fenetre.getByRole('option', { name: 'Super-utilisateur' }),
  ).toHaveCount(0);
  await fenetre.getByRole('button', { name: 'Annuler' }).click();
});
