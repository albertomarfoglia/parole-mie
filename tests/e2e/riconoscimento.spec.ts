/**
 * Riconoscimento vocale vero, con Vosk (ASR-1–4, PERF-4, decisioni J1, J3, J5).
 * Il microfono finto di Chromium ripete «pane» (Piper, tests/fixtures/pane.wav).
 *
 * Serve il modello in dist/models/ (`npm run asr:modello` prima della build): senza, il test
 * si salta. In CI non c'è, per non scaricare 48 MB a ogni pull request.
 */
import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { aggiungiParola, controllaNessunRosso, fixture, primoAccesso } from './supporto';

const MODELLO = fileURLToPath(
  new URL('../../dist/models/vosk-model-small-it-0.22.tar.gz', import.meta.url),
);

test.skip(!existsSync(MODELLO), 'Modello Vosk assente: npm run asr:modello, poi npm run build');
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);
test.use({
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${fixture('pane.wav')}`,
    ],
  },
});

test('scarica il modello, riconosce «pane» in «Dillo tu» e fa la taratura', async ({ page }) => {
  await primoAccesso(page);
  await aggiungiParola(page, 'pane', 'pane.png');

  // Impostazioni: il modello si scarica solo su richiesta (PERF-4).
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  const sezione = page.getByTestId('riconoscimento');
  await expect(sezione.getByRole('checkbox')).toHaveCount(0);
  await sezione.getByRole('button', { name: /Scarica il riconoscimento/ }).click();
  await expect(sezione.getByText(/Sto scaricando/)).toBeVisible();
  await expect(sezione.getByText('Il riconoscimento è nel tablet')).toBeVisible({
    timeout: 240_000,
  });
  await sezione.getByRole('checkbox', { name: /Ascolta la paziente/ }).check();
  await expect(sezione.getByRole('checkbox', { name: /Ascolta la paziente/ })).toBeChecked();

  // Sessione: «pane» si riconosce da solo, senza toccare «Detta!» (J3).
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();
  await expect(page.getByTestId('ti-ascolto')).toBeVisible({ timeout: 60_000 });
  await controllaNessunRosso(page, 'Dillo tu con il riconoscimento');
  await expect(page.getByTestId('risposta-giusta')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('risposta-giusta')).toHaveAttribute('data-esito', 'said');
  // Fino alla fine della sessione: la chiusura in «Facile» si riconosce anche lei.
  const avanti = page.getByRole('button', { name: 'Avanti' });
  const minuti = page.getByTestId('minuti');
  for (let i = 0; i < 6; i++) {
    await expect(avanti.or(minuti)).toBeVisible({ timeout: 60_000 });
    if (await minuti.isVisible()) break;
    await avanti.click();
  }
  await expect(minuti).toBeVisible();

  // Taratura (ASR-4): con una seconda parola, il tablet sente «pane» quando è il suo turno.
  await page.goto('./#/caregiver');
  await page.getByRole('button', { name: '2', exact: true }).click();
  for (const c of '580') await page.getByRole('button', { name: c, exact: true }).click();
  await aggiungiParola(page, 'mela', 'mela.png');
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await page.getByRole('button', { name: 'Inizia la taratura' }).click();
  const taratura = page.getByTestId('taratura');
  for (let n = 1; n <= 2; n++) {
    await expect(taratura.getByText(`Parola ${n} di 2`)).toBeVisible();
    const parola = (await taratura.locator('.parola strong').textContent()) ?? '';
    if (parola === 'pane') {
      await expect(taratura.getByTestId('sentito')).toHaveText(/Ho sentito «pane»/, {
        timeout: 30_000,
      });
      await taratura.getByRole('button', { name: 'L’ha detta', exact: true }).click();
    } else {
      await taratura.getByRole('button', { name: 'Non l’ha detta' }).click();
    }
  }
  await expect(taratura.getByText('Taratura finita')).toBeVisible();
  await expect(taratura.getByTestId('soglia-suggerita')).toContainText('100%');
});
