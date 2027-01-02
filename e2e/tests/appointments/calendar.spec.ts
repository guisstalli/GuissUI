import { expect, test } from '../../fixtures/auth-request';

const AGENDA = '/gestion/rendez-vous';

test("l'écran s'ouvre sur la journée, avec ses cinq chiffres", async ({
  page,
}) => {
  await page.goto(AGENDA);
  await expect(
    page.getByRole('heading', { name: 'Rendez-vous', level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: "Aujourd'hui", level: 2 }),
  ).toBeVisible();

  const tuiles = page.getByRole('group', {
    name: 'Filtrer les rendez-vous du jour',
  });
  await expect(tuiles.getByRole('button')).toHaveCount(5);
  await expect(tuiles.getByText('indisponible')).toHaveCount(0);
});

test('une tuile filtre la journée', async ({ page }) => {
  await page.goto(AGENDA);
  const tuile = page.getByRole('button', { name: /À confirmer/ });
  await tuile.click();
  await expect(page).toHaveURL(/etat=attente/);
  await expect(tuile).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('heading', { name: 'À confirmer', level: 2 }),
  ).toBeVisible();
});

test('vue calendrier visible', async ({ page }) => {
  await page.goto(AGENDA);
  await page.getByRole('button', { name: 'Semaine', exact: true }).click();

  const grille = page.getByRole('table', { name: /Rendez-vous de la semaine/ });
  await expect(grille).toBeVisible();
  await expect(
    grille.getByRole('link', { name: /Ouvrir la journée du lundi/ }),
  ).toBeVisible();
  await expect(grille.getByRole('rowheader').first()).toHaveText(/^\d{2}:00$/);
});

test('les flèches changent de semaine, puis on revient', async ({ page }) => {
  await page.goto(`${AGENDA}?vue=semaine`);
  const titre = page.getByRole('heading', { name: /^Semaine du/, level: 2 });
  const cetteSemaine = await titre.textContent();

  await page.getByRole('button', { name: 'Semaine suivante' }).click();
  await expect(titre).not.toHaveText(cetteSemaine ?? '');
  await page.getByRole('button', { name: 'Cette semaine' }).click();
  await expect(titre).toHaveText(cetteSemaine ?? '');
});

test("la journée mène aux réglages de l'agenda", async ({ page }, infos) => {
  test.skip(
    infos.project.name === 'technicien',
    "Le technicien n'a pas les réglages",
  );
  await page.goto(AGENDA);
  await page.getByRole('link', { name: "Réglages de l'agenda" }).click();
  await expect(page).toHaveURL(/\/gestion\/rendez-vous\/config/);
});
