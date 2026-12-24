/**
 * Dialoghi (EX-DIA, SCR-1, SCR-2, CARE-8, decisioni I4, I7): il caregiver crea un dialogo
 * nella scheda «Dialoghi»; nella sessione arriva prima della chiusura: prima «Leggiamo
 * insieme», poi «Ora tu!» con le battute sue.
 */
import { expect, test, type Page } from '@playwright/test';
import {
  aggiungiParola,
  controllaBersagli,
  controllaNessunRosso,
  digitaPin,
  primoAccesso,
  registra,
} from './supporto';

test.setTimeout(150_000);

test('un dialogo del caregiver arriva nella sessione (EX-DIA)', async ({ page }) => {
  await primoAccesso(page);
  await aggiungiParola(page, 'caffè', 'tazza.png');

  await page.getByRole('button', { name: 'Dialoghi' }).click();
  await expect(page.getByText(/Nessun dialogo/)).toBeVisible();
  await page.getByRole('button', { name: 'Nuovo dialogo' }).click();
  await page.getByRole('button', { name: 'Salva dialogo' }).click();
  await expect(page.getByText('Scrivi il titolo.')).toBeVisible();
  await page.getByLabel(/^Titolo/).fill('Al bar');
  const testi = page.getByLabel('Testo', { exact: true });
  await testi.nth(0).fill('Buongiorno, cosa prende?');
  await testi.nth(1).fill('Vorrei un caffè, per favore');
  await registra(page, /^Ascolta: La tua voce · Battuta 1/);
  await registra(page, /^Ascolta: La tua voce · Battuta 2/);
  await page.getByRole('button', { name: 'Salva dialogo' }).click();
  await expect(page.getByText('Al bar')).toBeVisible();
  await expect(page.getByText('2 battute')).toBeVisible();

  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await page.getByRole('checkbox', { name: 'Ascolta e scegli' }).uncheck();
  await page.getByRole('checkbox', { name: 'Dialoghi' }).check();
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();

  // Nucleo: una parola.
  await page.getByRole('button', { name: 'Detta!' }).click();
  await page.getByRole('button', { name: 'Avanti' }).click();

  // Leggiamo insieme: «Avanti» arriva dopo aver ascoltato.
  const dialogo = page.getByTestId('dialogo');
  await expect(dialogo).toHaveAttribute('data-fase', 'insieme');
  await expect(page.getByText('Buongiorno, cosa prende?')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Avanti' })).toHaveCount(0);
  await controllaBersagli(page, 'Dialogo, leggiamo insieme');
  await controllaNessunRosso(page, 'Dialogo, leggiamo insieme');
  await page.getByRole('button', { name: 'Ascolta' }).click();
  await expect(page.getByRole('button', { name: 'Avanti' })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Avanti' }).click();

  // Ora tu: la battuta dell'altra persona e la sua, intera al livello 1.
  await expect(dialogo).toHaveAttribute('data-fase', 'ripeti');
  await expect(page.getByTestId('battuta-sua')).toHaveText('Vorrei un caffè, per favore');
  await controllaBersagli(page, 'Dialogo, ora tu');
  await page.getByRole('button', { name: 'Detta!' }).click();
  await page.getByRole('button', { name: 'Avanti' }).click();
  await expect(dialogo).toHaveAttribute('data-fase', 'fine');
  await expect(page.getByText(/errore|sbagli/i)).toHaveCount(0);
  await page.getByRole('button', { name: 'Avanti' }).click();

  // Chiusura e fine positiva (FB-5).
  const fine = page.getByRole('heading', { name: 'Che bella sessione!' });
  for (let i = 0; i < 10 && (await fine.count()) === 0; i++) {
    const tocca = (nome: string) =>
      page
        .getByRole('button', { name: nome })
        .click({ timeout: 2000 })
        .catch(() => undefined);
    if (await page.getByRole('button', { name: 'Avanti' }).isVisible()) await tocca('Avanti');
    else if (await page.getByRole('button', { name: 'Detta!' }).isVisible()) await tocca('Detta!');
    else await page.waitForTimeout(300);
  }
  await expect(fine).toBeVisible();

  // Nel report la battuta ripetuta ha la sua tabella (CARE-6).
  await page.goto('./#/caregiver/report');
  await digitaPin(page, '2580');
  const dialoghi = page.getByTestId('report-dialoghi');
  await expect(dialoghi.getByRole('row').nth(1)).toContainText('Dialoghi');
});

/** Il fumetto si vede intero dentro l'elenco delle battute. */
async function fumettoIntero(page: Page, testo: string): Promise<boolean> {
  const elenco = await page.getByTestId('battute-insieme').boundingBox();
  const fumetto = await page.getByText(testo).boundingBox();
  if (!elenco || !fumetto) return false;
  return fumetto.y >= elenco.y - 1 && fumetto.y + fumetto.height <= elenco.y + elenco.height + 1;
}

test('su uno schermo piccolo le battute non si tagliano: l’elenco segue la voce (EX-DIA)', async ({
  page,
}, info) => {
  await page.setViewportSize(
    info.project.name.includes('verticale')
      ? { width: 600, height: 960 }
      : { width: 960, height: 600 },
  );
  await primoAccesso(page);
  await aggiungiParola(page, 'caffè', 'tazza.png');
  await page.getByRole('button', { name: 'Dialoghi' }).click();
  await page.getByRole('button', { name: 'Nuovo dialogo' }).click();
  await page.getByLabel(/^Titolo/).fill('Al bar');
  await page.getByRole('button', { name: 'Aggiungi una battuta' }).click();
  await page.getByRole('button', { name: 'Aggiungi una battuta' }).click();
  const battute = [
    'Buongiorno, cosa prende?',
    'Vorrei un caffè, per favore',
    'Ecco il caffè, vuole anche lo zucchero?',
    'Sì, grazie mille',
  ];
  const testi = page.getByLabel('Testo', { exact: true });
  for (const [i, b] of battute.entries()) {
    await testi.nth(i).fill(b);
    await registra(page, new RegExp(`^Ascolta: La tua voce · Battuta ${i + 1}`));
  }
  await page.getByRole('button', { name: 'Salva dialogo' }).click();
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await page.getByRole('checkbox', { name: 'Ascolta e scegli' }).uncheck();
  await page.getByRole('checkbox', { name: 'Dialoghi' }).check();
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();
  await page.getByRole('button', { name: 'Detta!' }).click();
  await page.getByRole('button', { name: 'Avanti' }).click();

  await expect(page.getByTestId('dialogo')).toHaveAttribute('data-fase', 'insieme');
  await expect.poll(() => fumettoIntero(page, battute[0] ?? '')).toBe(true);
  await page.getByRole('button', { name: 'Ascolta' }).click();
  // Mentre si sente l'ultima battuta, e alla fine, si vede intera.
  await expect(page.getByRole('button', { name: 'Avanti' })).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => fumettoIntero(page, battute[3] ?? '')).toBe(true);
});
