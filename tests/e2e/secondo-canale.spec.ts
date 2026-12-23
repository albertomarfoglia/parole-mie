/**
 * Secondo canale della sessione (M2.2, §7.2, decisione H4): dopo «Dillo tu», «Componi» per la
 * parola con «Ancora» e «Leggi e abbina» per le altre. Senza errori (H3, H10).
 */
import { expect, test } from '@playwright/test';
import { aggiungiParola, controllaBersagli, controllaNessunRosso, primoAccesso } from './supporto';

test.setTimeout(120_000);

test('dopo «Dillo tu» arrivano «Componi» e «Leggi e abbina» (EX-SIL, EX-LEG)', async ({ page }) => {
  await primoAccesso(page);
  for (const [testo, foto] of [
    ['caffè', 'tazza.png'],
    ['pane', 'pane.png'],
    ['chiave', 'chiave.png'],
    ['mela', 'mela.png'],
  ] as const) {
    await aggiungiParola(page, testo, foto);
  }
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await page.getByRole('checkbox', { name: 'Leggi e abbina' }).check();
  await page.getByRole('checkbox', { name: 'Componi' }).check();
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();

  // Riscaldamento: 2 «Ascolta e scegli».
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Foto 1' }).click();
    await page.getByRole('button', { name: 'Avanti' }).click();
  }
  // Nucleo: la prima parola con «Ancora», le altre con «Detta!».
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: i === 0 ? 'Ancora' : 'Detta!' }).click();
    await page.getByRole('button', { name: 'Avanti' }).click();
  }

  // Componi: prima una tessera sbagliata, che non si muove; quella giusta si illumina.
  await expect(page.getByRole('list', { name: 'Parola da comporre' })).toBeVisible();
  await controllaBersagli(page, 'Componi');
  await controllaNessunRosso(page, 'Componi');
  const caselle = page.getByRole('list', { name: 'Parola da comporre' }).getByRole('listitem');
  const sillabe = await caselle.count();
  const tessere = page.getByRole('button', { name: /^Sillaba / });
  const suggerita = page.locator('.tessera.suggerita');
  for (let n = 0; n < sillabe; n++) {
    // Tocca la prima tessera libera: se è sbagliata, si illumina la giusta e si tocca quella.
    await tessere.and(page.locator(':enabled')).first().click();
    if ((await suggerita.count()) > 0) {
      await controllaNessunRosso(page, 'Componi con la tessera illuminata');
      await suggerita.click();
    }
  }
  await expect(page.getByText(/^Sì! /)).toBeVisible();
  await expect(page.getByText(/errore|sbagli/i)).toHaveCount(0);
  await page.getByRole('button', { name: 'Avanti' }).click();

  // Leggi e abbina: la parola scritta, nessun audio finché non sceglie, poi l'invito a leggerla.
  for (let i = 0; i < 3; i++) {
    await expect(page.getByRole('button', { name: 'Ascolta', exact: true })).toHaveCount(0);
    if (i === 0) {
      await controllaBersagli(page, 'Leggi e abbina');
      await controllaNessunRosso(page, 'Leggi e abbina');
    }
    await page.getByRole('button', { name: 'Foto 1' }).click();
    await expect(page.getByText('Leggila!')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Detta!' })).toHaveCount(0);
    if (i === 0) await controllaBersagli(page, 'Leggi e abbina dopo la scelta');
    await page.getByRole('button', { name: 'Avanti' }).click();
  }

  // Chiusura in «Facile» e fine sessione positiva (FB-5).
  const risposta = page.getByTestId('risposta-giusta');
  for (let i = 0; i < 4 && (await risposta.count()) === 0; i++) {
    await page.getByRole('button', { name: 'Detta!' }).click();
    await page.waitForTimeout(300);
  }
  await page.getByRole('button', { name: 'Avanti' }).click();
  await expect(page.getByRole('heading', { name: 'Che bella sessione!' })).toBeVisible();
});
