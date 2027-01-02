import { test, expect } from '../../fixtures/auth-request';

/** Lecture seule : aucune écriture ne part, même quand une fenêtre s'ouvre. */
const ouvrir = async (page: import('@playwright/test').Page) => {
  const ecritures: string[] = [];
  page.on('request', (requete) => {
    if (
      requete.method() !== 'GET' &&
      requete.url().includes('/depistage/sites/')
    ) {
      ecritures.push(`${requete.method()} ${requete.url()}`);
    }
  });
  await page.goto('/sites');
  await expect(page.getByText(/^\d+ sites? actifs?/)).toBeVisible({
    timeout: 15_000,
  });
  return ecritures;
};

test('la liste donne le compte, et la recherche la réduit', async ({
  page,
}) => {
  await ouvrir(page);
  await expect(
    page.getByRole('button', { name: /^Modifier le site/ }).first(),
  ).toBeVisible();
  await page.getByLabel('Chercher un site').fill('zzz-introuvable');
  await expect(page.getByText('Aucun site ne correspond.')).toBeVisible();
  await page.getByRole('button', { name: 'Tout afficher' }).click();
  await expect(
    page.getByRole('button', { name: /^Modifier le site/ }).first(),
  ).toBeVisible();
});

test('ajouter un site exige un nom et un code', async ({ page }) => {
  const ecritures = await ouvrir(page);
  await page.getByRole('button', { name: 'Ajouter un site' }).click();
  const fenetre = page.getByRole('dialog', { name: 'Ajouter un site' });
  await fenetre.getByRole('button', { name: 'Ajouter' }).click();
  await expect(fenetre.getByText('Écrivez le nom du site.')).toBeVisible();
  await expect(fenetre.getByText('Écrivez le code du site.')).toBeVisible();
  await fenetre.getByRole('button', { name: 'Annuler' }).click();
  await expect(fenetre).toBeHidden();
  expect(ecritures).toEqual([]);
});

test('« Non » laisse le site actif', async ({ page }) => {
  const ecritures = await ouvrir(page);
  await page
    .getByRole('button', { name: /^Désactiver le site/ })
    .first()
    .click();
  const question = page.getByRole('dialog', { name: 'Désactiver ce site ?' });
  await question.getByRole('button', { name: 'Non' }).click();
  await expect(question).toBeHidden();
  expect(ecritures).toEqual([]);
});
