/**
 * «Scrivi» nel secondo canale (M2.3, EX-SCR, decisioni H2, H3): 3 copie con il modello, poi a
 * memoria; una lettera sbagliata non viene scritta e il tasto giusto si illumina.
 */
import { expect, test, type Page } from '@playwright/test';
import {
  aggiungiParola,
  apriScheda,
  controllaBersagli,
  controllaNessunRosso,
  primoAccesso,
} from './supporto';

test.setTimeout(120_000);

/** Scrive la parola toccando i tasti; con `sbaglia` tocca prima un tasto sbagliato. */
async function scrivi(page: Page, parola: string, sbaglia = false): Promise<void> {
  for (const lettera of [...parola.toLocaleUpperCase('it')]) {
    if (sbaglia) {
      // Un tasto qualsiasi diverso da quello giusto: sullo smartphone la tastiera è ridotta (L2).
      await page.locator('.tasto').filter({ hasNotText: lettera }).first().click();
      await expect(page.locator('.tasto.suggerito')).toHaveText(lettera);
      await controllaNessunRosso(page, 'Scrivi con il tasto illuminato');
      sbaglia = false;
    }
    await page.getByRole('button', { name: lettera, exact: true }).click();
  }
}

test('Scrivi: tre copie, poi a memoria, senza errori (EX-SCR)', async ({ page }) => {
  await primoAccesso(page);
  for (const [testo, foto] of [
    ['pane', 'pane.png'],
    ['mela', 'mela.png'],
  ] as const) {
    await aggiungiParola(page, testo, foto);
  }
  await apriScheda(page, 'Impostazioni');
  await page.getByRole('checkbox', { name: 'Scrivi' }).check();
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();

  // Riscaldamento e nucleo, finché arriva «Scrivi».
  const schermata = page.getByTestId('scrivi');
  for (let i = 0; i < 8 && (await schermata.count()) === 0; i++) {
    const detta = page.getByRole('button', { name: 'Detta!' });
    if (await detta.count()) await detta.click();
    else await page.getByRole('button', { name: 'Foto 1' }).click();
    await page.getByRole('button', { name: 'Avanti' }).click();
    await page.waitForTimeout(300);
  }
  await expect(schermata).toHaveAttribute('data-fase', 'copia');
  const modello = await page.getByTestId('modello').innerText();
  const parola = modello.toLocaleLowerCase('it');

  await controllaBersagli(page, 'Scrivi', 'body', 24, '.tastiera');
  await controllaBersagli(page, 'Tastiera di Scrivi', '.tastiera', 12);
  await controllaNessunRosso(page, 'Scrivi');

  // Tre copie con il modello: la prima con un tasto sbagliato, che non viene scritto.
  await scrivi(page, parola, true);
  await scrivi(page, parola);
  await scrivi(page, parola);
  await expect(schermata).toHaveAttribute('data-fase', 'memoria');
  await expect(page.getByTestId('modello')).toHaveCount(0);

  // A memoria, poi l'invito a ripeterla e «Avanti».
  await scrivi(page, parola);
  await expect(schermata).toHaveAttribute('data-fase', 'fine');
  await expect(page.getByText('Ripetila!')).toBeVisible();
  await expect(page.getByText(/errore|sbagli/i)).toHaveCount(0);
  await controllaBersagli(page, 'Scrivi finita');
  await page.getByRole('button', { name: 'Avanti' }).click();
  await expect(schermata.or(page.getByRole('button', { name: 'Detta!' }))).toBeVisible();
});
