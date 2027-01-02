import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { imprimerPdf } from '../imprimer-pdf';

const cadres = () => document.querySelectorAll('iframe');

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:ordonnance');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => cadres().forEach((cadre) => cadre.remove()));

test('imprime dans un cadre caché, un seul à la fois', async () => {
  const imprimer = vi.fn();
  const lancer = async () => {
    const fin = imprimerPdf(new Blob(['%PDF']));
    const [cadre] = cadres();
    Object.defineProperty(cadre, 'contentWindow', {
      value: { focus: vi.fn(), print: imprimer },
      configurable: true,
    });
    cadre.dispatchEvent(new Event('load'));
    await fin;
  };

  await lancer();
  await lancer();

  expect(imprimer).toHaveBeenCalledTimes(2);
  expect(cadres()).toHaveLength(1);
  expect(cadres()[0]).not.toBeVisible();
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
});

test('rejette si le navigateur refuse d’imprimer', async () => {
  const fin = imprimerPdf(new Blob(['%PDF']));
  const [cadre] = cadres();
  Object.defineProperty(cadre, 'contentWindow', {
    value: {
      focus: vi.fn(),
      print: () => {
        throw new Error('refus');
      },
    },
  });
  cadre.dispatchEvent(new Event('load'));
  await expect(fin).rejects.toThrow('refus');
});
