import { expect, test } from '../../fixtures/auth-request';

const LISTE = '/gestion/evenements';

// Écran de l'accueil et du médecin : le technicien y lit le droit qui manque.
test.beforeEach(({ page: _page }, infos) => {
  test.skip(
    infos.project.name === 'technicien',
    "Le technicien n'a pas les événements",
  );
});

test('liste des événements chargée', async ({ page }) => {
  await page.goto(LISTE);
  await expect(
    page.getByRole('heading', { name: 'Dépistages', level: 2 }),
  ).toBeVisible();
  await expect(
    page.getByText(/^\d+ en cours aujourd'hui · \d+ planifiés?$/),
  ).toBeVisible();
});

test('chaque ligne dit son état', async ({ page }) => {
  await page.goto(LISTE);
  const ligne = page.getByRole('listitem').filter({
    has: page.getByRole('heading', { level: 3 }),
  });
  await expect(ligne.first()).toBeVisible();
  await expect(
    ligne
      .first()
      .getByText(/^(Planifié|Brouillon|En cours|Terminé|Annulé)$/),
  ).toBeVisible();
});

test('filtre par statut fonctionne', async ({ page }) => {
  await page.goto(LISTE);
  const filtres = page.getByRole('group', { name: 'Filtrer par état' });
  const passes = filtres.getByRole('button', { name: /^Passés/ });
  await passes.click();
  await expect(passes).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/statut=passes/);
  await expect(page.getByText(/^(Planifié|Brouillon)$/)).toHaveCount(0);
});

test('bouton Nouvel événement ouvre le formulaire de création', async ({
  page,
}) => {
  await page.goto(LISTE);
  await page.getByRole('link', { name: 'Nouvel événement' }).click();

  await expect(page).toHaveURL(/\/gestion\/evenements\/nouveau$/);
  await expect(
    page.getByRole('heading', { name: 'Nouvel événement' }),
  ).toBeVisible();
});

test('clic événement navigue vers détail', async ({ page }) => {
  await page.goto(LISTE);
  // « Inscrits », ou « Pointer » pendant l'événement : les deux y mènent.
  await page
    .getByRole('link', { name: /^(Inscrits|Pointer) : / })
    .first()
    .click();

  await expect(page).toHaveURL(/\/gestion\/evenements\/\d+\/inscriptions$/);
  await expect(
    page.getByRole('heading', { name: 'Pointage', level: 2 }),
  ).toBeVisible();
  await expect(
    page.getByRole('searchbox', { name: 'Chercher un inscrit' }),
  ).toBeVisible();
});
