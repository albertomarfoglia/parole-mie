/**
 * Parole di prova: si caricano, con frasi e dialoghi di prova (decisione I9), si usano in una
 * sessione e si tolgono (pacchetto demo).
 */
import { expect, test } from '@playwright/test';
import { primoAccesso } from './supporto';

test.setTimeout(240_000);

test('carica le parole di prova, le usa in una sessione e poi le toglie', async ({ page }) => {
  await primoAccesso(page);
  await page.getByRole('button', { name: 'Carica parole di prova' }).click();
  // 158 immagini da convertire in WebP: qualche secondo su un tablet lento.
  await expect(page.getByRole('status')).toHaveText('Parole di prova caricate: 158.', {
    timeout: 120_000,
  });
  await expect(page.getByRole('listitem')).toHaveCount(158);
  const caffe = page.getByRole('listitem').filter({ hasText: 'caffè' });
  await expect(caffe).toContainText('Cibo e bevande');

  // Le immagini sono WebP quadrati da 1024 px, come le foto del caregiver (PERF-3).
  const foto = await caffe.locator('img').evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    return { l: img.naturalWidth, a: img.naturalHeight };
  });
  expect(foto).toEqual({ l: 1024, a: 1024 });

  // Con le parole arrivano le frasi di «Chi fa cosa» e i dialoghi di prova.
  await page.getByRole('button', { name: 'Frasi' }).click();
  await expect(page.getByText('La nonna beve l’acqua')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(43);
  await page.getByRole('button', { name: 'Dialoghi' }).click();
  await expect(page.getByText('Al bar')).toBeVisible();
  await expect(page.getByText('Al telefono')).toBeVisible();

  // Una sessione parte subito: Ascolta e scegli ha la voce e le foto delle parole di prova.
  await page.getByRole('button', { name: 'Esci' }).click();
  await page.getByRole('button', { name: 'Allenati' }).click();
  await expect(page.getByRole('button', { name: /^Foto \d$/ })).toHaveCount(2);
  await page.getByRole('button', { name: 'Foto 1' }).click();
  await expect(page.locator('.carta.giusta')).toHaveCount(1);
  await page.getByRole('button', { name: 'Pausa' }).click();
  await page.getByRole('button', { name: 'Casa' }).click();

  // Togliendole, l'elenco torna vuoto e i temi restano.
  await page.getByRole('button', { name: 'Area caregiver' }).click();
  for (const c of '2580') await page.getByRole('button', { name: c, exact: true }).click();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Togli parole di prova' }).click();
  await expect(page.getByRole('status')).toHaveText('Parole di prova tolte: 158.');
  await expect(page.getByText('Nessuna parola. Aggiungi la prima!')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Togli parole di prova' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Dialoghi' }).click();
  await expect(page.getByText(/Nessun dialogo/)).toBeVisible();
});
