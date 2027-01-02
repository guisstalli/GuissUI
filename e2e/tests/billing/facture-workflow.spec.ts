import { test, expect } from '../../fixtures/auth-request';

/**
 * Lecture seule, sauf la fenêtre ouverte puis refermée : aucune facture n'est
 * créée, encaissée ni annulée par ces tests.
 */
const ouvrir = async (page: import('@playwright/test').Page) => {
  await page.goto('/facturation');
  await expect(
    page.getByRole('heading', { name: 'Toutes les factures' }),
  ).toBeVisible({ timeout: 15_000 });
};

test('les trois cartes filtrent la liste', async ({ page }) => {
  await ouvrir(page);
  const cartes = page.getByRole('group', { name: 'Filtrer les factures' });
  await expect(cartes.getByRole('button')).toHaveCount(3);

  const demande = page.waitForRequest((requete) =>
    /\/billing\/factures\/\?.*statut=emise/.test(requete.url()),
  );
  await cartes.getByRole('button', { name: /À payer/ }).click();
  await demande;
  await expect(
    page.getByRole('heading', { name: 'Factures à payer' }),
  ).toBeVisible();
  await expect(
    cartes.getByRole('button', { name: /À payer/ }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('une facture payée propose son reçu, jamais l’encaissement', async ({
  page,
}) => {
  await ouvrir(page);
  await page
    .getByRole('group', { name: 'Filtrer les factures' })
    .getByRole('button', { name: /Payées/ })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Factures payées' }),
  ).toBeVisible();
  const vide = page.getByText('Aucune facture ne correspond.');
  const recus = page.getByRole('button', { name: /^Reçu de / });
  await expect(vide.or(recus.first())).toBeVisible();
  await expect(page.getByRole('button', { name: /^Encaisser/ })).toHaveCount(0);
});

test('« Nouvelle facture » dit ce qui manque et n’envoie rien', async ({
  page,
}) => {
  const ecritures: string[] = [];
  page.on('request', (requete) => {
    if (
      requete.method() !== 'GET' &&
      requete.url().includes('/billing/factures/')
    ) {
      ecritures.push(requete.url());
    }
  });
  await ouvrir(page);
  await page.getByRole('button', { name: 'Nouvelle facture' }).click();
  const fenetre = page.getByRole('dialog', { name: 'Nouvelle facture' });
  await fenetre.getByRole('button', { name: 'Créer et encaisser' }).click();
  await expect(
    fenetre.getByText('Choisissez au moins une prestation.'),
  ).toBeVisible();
  await expect(
    fenetre.getByText('Indiquez un montant supérieur à 0.'),
  ).toBeVisible();
  await fenetre.getByRole('button', { name: 'Fermer' }).click();
  await expect(fenetre).toBeHidden();
  expect(ecritures).toEqual([]);
});

test('une ancienne adresse de facture mène à la liste', async ({ page }) => {
  await page.goto('/facturation/1');
  await expect(page).toHaveURL(/\/facturation$/);
});
