import { expect, type Page, test } from '@playwright/test';

/**
 * Pages publiques des journées, sans compte.
 *
 * L'API est simulée : ces tests ne dépendent ni d'une base remplie, ni d'une
 * date qui finit par passer. Rien n'y est conditionnel : une page vide échoue.
 */
const JOURNEE = {
  numero_evenement: 'EVT-E2E-1',
  titre: 'Dépistage à la mairie de Mbour',
  description: '',
  description_html: '<p>Apportez vos lunettes.</p>',
  slug: 'depistage-mbour-e2e',
  date_event: '2999-01-16',
  date_fin: null,
  heure_debut: '08:00:00',
  heure_fin: '14:00:00',
  lieu: 'Mairie de Mbour',
  ville: 'Mbour',
  capacite_max: 150,
  places_restantes: 42,
  pour_conducteurs: false,
  type_examen: 'adulte',
  statut: 'planifie',
  gratuit: true,
  publication: 'publie',
  lien_inscription_externe: '',
  affiche: null,
  cadrage_x: 50,
  cadrage_y: 50,
};

const FICHE = `/public/evenements/${JOURNEE.slug}`;

async function simulerApi(page: Page) {
  const envois: unknown[] = [];
  await page.route('**/api/v1/events/public/**', async (route) => {
    const requete = route.request();
    const { pathname } = new URL(requete.url());
    if (pathname.endsWith('/inscrire/')) {
      envois.push(requete.postDataJSON());
      return route.fulfill({
        status: 201,
        json: { numero_inscription: 'INS-E2E-1', token_annulation: 'jeton' },
      });
    }
    if (pathname.endsWith(`/${JOURNEE.slug}/`))
      return route.fulfill({ json: JOURNEE });
    return route.fulfill({
      json: { count: 1, next: null, previous: null, results: [JOURNEE] },
    });
  });
  return envois;
}

test('la liste publique montre la journée, sans connexion', async ({
  page,
}) => {
  await simulerApi(page);
  await page.goto('/public/evenements');
  await expect(page.getByText(JOURNEE.titre).first()).toBeVisible();
  await expect(page).toHaveURL(/\/public\/evenements$/);
});

test('la fiche donne le titre, le lieu et les places', async ({ page }) => {
  await simulerApi(page);
  await page.goto(FICHE);
  await expect(
    page.getByRole('heading', { level: 1, name: JOURNEE.titre }),
  ).toBeVisible();
  await expect(page.getByText(JOURNEE.lieu).first()).toBeVisible();
  await expect(page.getByText('42 places').first()).toBeVisible();
});

test('un ancien lien mène à la nouvelle adresse', async ({ page }) => {
  await simulerApi(page);
  await page.goto(`/evenements/${JOURNEE.slug}`);
  await expect(page).toHaveURL(new RegExp(`${FICHE}$`));
});

test('« S’inscrire » mène au formulaire, et l’inscription donne un numéro', async ({
  page,
}) => {
  const envois = await simulerApi(page);
  await page.goto(FICHE);
  await page.getByRole('link', { name: 'S’inscrire', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${FICHE}/inscription$`));

  await page.getByLabel('Prénom', { exact: true }).fill('Fatou');
  await page.getByLabel('Nom', { exact: true }).fill('Diop');
  await page.getByLabel('Date de naissance').fill('1991-04-03');
  await page.getByLabel('Sexe').selectOption({ label: 'Femme' });
  await page.getByRole('button', { name: 'Confirmer mon inscription' }).click();

  await expect(
    page.getByRole('heading', { name: 'Votre place est gardée' }),
  ).toBeVisible();
  await expect(page.getByText('INS-E2E-1')).toBeVisible();
  expect(envois).toHaveLength(1);
  expect(envois[0]).toMatchObject({ prenom: 'Fatou', nom: 'Diop' });
});
