/**
 * «Azioni» (EX-AZI, decisione I2): il caregiver aggiunge un verbo con un video della galleria,
 * ricompresso nel tablet; la paziente vede il video muto due volte, poi «Rivedi», con gli
 * stessi aiuti e la stessa autovalutazione di «Dillo tu».
 */
import { expect, test } from '@playwright/test';
import {
  controllaBersagli,
  controllaNessunRosso,
  fixture,
  primoAccesso,
  registra,
} from './supporto';

test.setTimeout(120_000);

test('un verbo con il video fa «Azioni» nella sessione (EX-AZI)', async ({ page }) => {
  await primoAccesso(page);
  await page.getByRole('button', { name: 'Nuova parola' }).click();
  await page.getByTestId('foto-galleria').setInputFiles(fixture('tazza.png'));
  await page.getByLabel('Parola', { exact: true }).fill('bere');
  await page.getByLabel('Tipo').selectOption('verb');
  await expect(page.getByText(/verbo all’infinito/)).toBeVisible();
  await expect(page.getByText(/Nessun video/)).toBeVisible();
  await page.getByTestId('video-galleria').setInputFiles(fixture('azione.webm'));
  await expect(page.getByTestId('anteprima-video')).toBeVisible({ timeout: 20_000 });
  await registra(page, 'Ascolta: Parola intera');
  await page.getByRole('button', { name: 'Salva parola' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'bere' })).toBeVisible();

  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await page.getByRole('checkbox', { name: 'Ascolta e scegli' }).uncheck();
  await page.getByRole('checkbox', { name: 'Azioni' }).check();
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();

  // Il video parte da solo, muto, e si vede due volte; poi resta fermo con «Rivedi».
  const video = page.getByTestId('video-azione');
  await expect(video.locator('video')).toBeVisible();
  expect(await video.locator('video').evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
  await expect(video).toHaveAttribute('data-visti', '2', { timeout: 30_000 });
  const rivedi = page.getByRole('button', { name: 'Rivedi' });
  await expect(rivedi).toBeVisible();
  await controllaBersagli(page, 'Azioni');
  await controllaNessunRosso(page, 'Azioni');
  await rivedi.click();
  await expect(video).toHaveAttribute('data-visti', '0');
  await expect(rivedi).toHaveCount(0);

  // Gli aiuti di «Dillo tu»: il primo mostra la sillaba iniziale.
  await page.getByRole('button', { name: 'Aiuto' }).click();
  await expect(page.getByTestId('aiuto-visibile')).toBeVisible();
  await page.getByRole('button', { name: 'Detta!' }).click();
  await expect(page.getByTestId('risposta-giusta')).toBeVisible();
  await page.getByRole('button', { name: 'Avanti' }).click();

  // Chiusura in «Facile» e fine sessione positiva (FB-5).
  const risposta = page.getByTestId('risposta-giusta');
  for (let i = 0; i < 4 && (await risposta.count()) === 0; i++) {
    await page.getByRole('button', { name: 'Detta!' }).click();
    await page.waitForTimeout(300);
  }
  await page.getByRole('button', { name: 'Avanti' }).click();
  await expect(page.getByRole('heading', { name: 'Che bella sessione!' })).toBeVisible();
});
