/**
 * Scelta del tema (HOME-4, decisione H6): spenta di base; se il caregiver la accende,
 * «Allenati» mostra le schede dei temi e «Tutte», e il nucleo prende le parole del tema scelto.
 */
import { expect, test } from '@playwright/test';
import { PAROLE_DEMO } from '../../src/demo/parole';
import { controllaBersagli, controllaNessunRosso, digitaPin, primoAccesso } from './supporto';

test.setTimeout(240_000);

const CIBO = new Set(PAROLE_DEMO.filter((p) => p.tema === 2).map((p) => p.testo));

test('con la scelta accesa, «Cibo e bevande» porta parole di quel tema (HOME-4)', async ({
  page,
}) => {
  await primoAccesso(page);
  await page.getByRole('button', { name: 'Carica parole di prova' }).click();
  await expect(page.getByRole('status')).toHaveText('Parole di prova caricate: 158.', {
    timeout: 120_000,
  });

  // Spenta di base: «Allenati» porta subito alla sessione.
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();
  await expect(page.getByTestId('inizio')).toBeVisible();

  await page.goto('./#/caregiver/impostazioni');
  await digitaPin(page, '2580');
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await page.getByRole('checkbox', { name: /sceglie un tema/ }).check();
  await expect(page.getByRole('checkbox', { name: /sceglie un tema/ })).toBeChecked();
  await page.waitForTimeout(500);

  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();
  await expect(page.getByRole('heading', { name: 'Che cosa alleniamo?' })).toBeVisible();
  const temi = page.getByTestId('temi');
  await expect(temi.getByRole('button')).toHaveText([
    'Tutte',
    'Famiglia',
    'Casa',
    'Cibo e bevande',
    'Fuori casa',
  ]);
  await controllaBersagli(page, 'Scelta del tema');
  await controllaNessunRosso(page, 'Scelta del tema');
  const misure = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  expect(misure, 'la scelta del tema non scorre').toBeLessThanOrEqual(0);
  await temi.getByRole('button', { name: 'Cibo e bevande' }).click();

  // Riscaldamento con «Ascolta e scegli», poi le parole del nucleo: tutte del tema scelto.
  await expect(page).toHaveURL(/#\/sessione\//);
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Foto 1' }).click();
    await page.getByRole('button', { name: 'Avanti' }).click();
  }
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Detta!' }).click();
    const scritta = page.getByTestId('risposta-giusta').locator('.parola');
    const parola = ((await scritta.textContent()) ?? '').trim().toLocaleLowerCase('it');
    expect(CIBO, `«${parola}» è di Cibo e bevande`).toContain(parola);
    await page.getByRole('button', { name: 'Avanti' }).click();
  }
});
