/**
 * Guida del caregiver (CARE-9, decisione K2): si apre dall'area caregiver, ha le schermate dentro
 * l'app e si stampa senza la barra delle schede.
 */
import { expect, test } from '@playwright/test';
import { primoAccesso } from './supporto';

test('la guida si apre con i capitoli e le schermate, e si stampa (CARE-9)', async ({ page }) => {
  await primoAccesso(page);
  await page.getByRole('button', { name: 'Guida' }).click();
  const guida = page.getByTestId('guida');
  await expect(guida).toBeVisible();
  await expect(guida.locator('[data-capitolo]')).toHaveCount(14);

  // L'indice porta al capitolo.
  await page.getByRole('button', { name: /Parole conquistate e album/ }).click();
  await expect(page.locator('[data-capitolo="conquista"]')).toBeInViewport();

  // Tutte le schermate si caricano, senza rete (sono nel bundle, PRIV-1).
  const immagini = guida.locator('img');
  const quante = await immagini.count();
  expect(quante).toBeGreaterThanOrEqual(13);
  for (let i = 0; i < quante; i++) {
    const img = immagini.nth(i);
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0))
      .toBe(true);
  }

  // In stampa spariscono la barra, l'indice e il pulsante.
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.barra')).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Capitoli' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Stampa' })).toBeHidden();
  await expect(guida.locator('[data-capitolo="report"]')).toBeVisible();
  await expect(guida.locator('[data-capitolo="esercizi"] [data-esercizio]')).toHaveCount(13);
});
