import { test, expect } from '../../fixtures/auth-request';

// Lire les analytiques est réservé au médecin et au super-utilisateur : pour
// les autres comptes, le renvoi est le comportement attendu.
test.beforeEach(({}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'docteur',
    `Le compte « ${testInfo.project.name} » n'ouvre pas les analytiques.`,
  );
});

test('sept onglets, chacun avec ses chiffres', async ({ page }) => {
  await page.goto('/analytics');
  await expect(page.getByRole('tab')).toHaveCount(7, { timeout: 15000 });
  await expect(
    page.getByRole('region', { name: 'Examens par public' }),
  ).toBeVisible({ timeout: 15000 });

  for (const [onglet, contenu] of [
    ['Acuité et réfraction', 'Acuité du meilleur œil, lunettes portées'],
    ['Glaucome', 'Tension oculaire, par œil'],
    ['Enfants', 'Lang II'],
    ['Diagnostics et antécédents', 'Diagnostics les plus fréquents'],
    ['Conducteurs', 'Examens de conducteurs, par site'],
    ['Sites', 'Tableau de synthèse'],
  ]) {
    await page.getByRole('tab', { name: onglet, exact: true }).click();
    await expect(
      page.getByRole('region', { name: contenu, exact: true }),
    ).toBeVisible({ timeout: 15000 });
  }
});

test('un filtre agit tout de suite et reste dans l’adresse', async ({
  page,
}) => {
  await page.goto('/analytics');
  const requete = page.waitForRequest(
    (r) =>
      r.url().includes('/analytics/overview/') &&
      r.url().includes('driver_scope=all'),
  );
  await page.getByLabel('Public').selectOption('tous');
  await requete;
  await expect(page).toHaveURL(/public=tous/);
});

test('« Voir en tableau » ouvre les valeurs du graphique', async ({ page }) => {
  await page.goto('/analytics');
  const carte = page.getByRole('region', { name: 'Examens par public' });
  await expect(carte).toBeVisible({ timeout: 15000 });
  const tableau = carte.getByText('Voir en tableau');
  // Moins de dix examens : la carte le dit, sans graphique ni tableau.
  if (await tableau.isVisible()) {
    await tableau.click();
    await expect(carte.getByRole('table')).toBeVisible();
  } else {
    await expect(carte).toContainText(/Pas assez de mesures|Aucune mesure/);
  }
});

test('l’ancienne page des conducteurs mène à leur onglet', async ({ page }) => {
  await page.goto('/conducteurs/analytics');
  await expect(page).toHaveURL(/\/analytics\?onglet=conducteurs/);
  await expect(
    page.getByRole('tab', { name: 'Conducteurs', selected: true }),
  ).toBeVisible({ timeout: 15000 });
});
