/**
 * «Ritmo e melodia» (EX-RIT, SYL-3, EX-4, decisione J7): si attiva solo dalla fase 4, su
 * indicazione del logopedista, e arriva nel secondo canale per la parola che ha avuto «Ancora».
 */
import { expect, test } from '@playwright/test';
import {
  aggiungiParola,
  apriScheda,
  controllaBersagli,
  controllaNessunRosso,
  primoAccesso,
  registra,
} from './supporto';

test.setTimeout(180_000);

test('dalla fase 4 il caregiver attiva il ritmo e la parola con «Ancora» si canta', async ({
  page,
}) => {
  // Conta gli audio che partono: con le sillabe registrate, il canto ne fa sentire di più.
  await page.addInitScript(() => {
    const w = window as unknown as { audioPartiti: number };
    w.audioPartiti = 0;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      w.audioPartiti++;
      return play.call(this);
    };
  });
  const audioPartiti = () =>
    page.evaluate(() => (window as unknown as { audioPartiti: number }).audioPartiti);

  await primoAccesso(page);
  for (const [testo, foto] of [
    ['caffè', 'tazza.png'],
    ['pane', 'pane.png'],
    ['chiave', 'chiave.png'],
    ['mela', 'mela.png'],
  ] as const) {
    await aggiungiParola(page, testo, foto);
    // Anche la seconda sillaba, con la voce, per «Ritmo e melodia» (decisione J7).
    await page.getByRole('listitem').filter({ hasText: testo }).click();
    await expect(page.getByTestId('altre-sillabe')).toBeVisible();
    await registra(page, /^Ascolta: Sillaba 2 /);
    await page.getByRole('button', { name: 'Salva parola' }).click();
    await expect(page.getByRole('heading', { name: 'Parole', exact: true })).toBeVisible();
  }

  await apriScheda(page, 'Impostazioni');
  // EX-4: livello C, prima della fase 4 non si vede nemmeno.
  await expect(page.getByRole('checkbox', { name: 'Ritmo e melodia' })).toHaveCount(0);
  page.on('dialog', (d) => void d.accept());
  for (const fase of ['2 · Più canali', '3 · Verbi e frasi', '4 · Dialoghi']) {
    await page.getByRole('button', { name: `Apri la fase ${fase}` }).click();
    await expect(page.getByTestId('fase')).toContainText(`Fase ${fase}`);
  }
  const ritmo = page.getByRole('checkbox', { name: 'Ritmo e melodia' });
  await expect(ritmo).not.toBeChecked();
  await ritmo.check();
  for (const nome of ['Ascolta e scegli', 'Leggi e abbina', 'Scrivi', 'Componi', 'Dialoghi']) {
    await page.getByRole('checkbox', { name: nome }).uncheck();
  }
  await expect(ritmo).toBeChecked();

  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();
  // Nucleo: la prima parola con «Ancora», le altre con «Detta!».
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: i === 0 ? 'Ancora' : 'Detta!' }).click();
    await page.getByRole('button', { name: 'Avanti' }).click();
  }

  // Ritmo e melodia: ascolta, insieme col tamburo, poi da sola.
  const schermo = page.getByTestId('ritmo');
  await expect(schermo).toHaveAttribute('data-passo', 'ascolta');
  await expect(page.getByRole('list', { name: 'Sillabe della parola' })).toBeVisible();
  await controllaBersagli(page, 'Ritmo e melodia');
  await controllaNessunRosso(page, 'Ritmo e melodia');
  // In alto i tre passi, come segni: quello in corso è «Ascolta».
  const segni = page.getByRole('list', { name: 'Passi dell’esercizio' });
  await expect(segni.locator('[aria-current="step"]')).toHaveText('Ascolta');
  const prima = await audioPartiti();
  await page.getByRole('button', { name: 'Ascolta' }).click();
  await page.getByRole('button', { name: 'Avanti' }).click({ timeout: 15_000 });
  // Le due sillabe con la voce e poi la parola intera.
  expect((await audioPartiti()) - prima).toBe(3);
  await expect(segni.locator('[aria-current="step"]')).toHaveText('Insieme');

  await expect(schermo).toHaveAttribute('data-passo', 'insieme');
  await page.getByRole('button', { name: 'Tocca' }).click();
  await page.getByRole('button', { name: 'Tocca' }).click();
  await page.getByRole('button', { name: 'Avanti' }).click({ timeout: 15_000 });

  await expect(schermo).toHaveAttribute('data-passo', 'tocca');
  await controllaBersagli(page, 'Ritmo e melodia, tocca a te');
  await page.getByRole('button', { name: 'Detta!' }).click();
  await expect(schermo).toHaveAttribute('data-passo', 'fine');
  await expect(page.getByText(/errore|sbagli/i)).toHaveCount(0);
  await page.getByRole('button', { name: 'Avanti' }).click();

  // Poi la chiusura e la fine della sessione.
  const avanti = page.getByRole('button', { name: 'Avanti' });
  const minuti = page.getByTestId('minuti');
  // La parola facile è in «Facile»: ogni «Detta!» toglie un aiuto, finché arriva la risposta.
  // Su una macchina lenta «Detta!» può sparire proprio mentre lo si tocca: allora il tocco
  // non aspetta (resterebbe fermo fino al limite del test) e si ricontrolla la schermata.
  for (let i = 0; i < 8 && !(await minuti.isVisible()); i++) {
    const detta = page.getByRole('button', { name: 'Detta!' });
    await expect(detta.or(avanti).or(minuti)).toBeVisible();
    const pulsante = (await detta.isVisible()) ? detta : avanti;
    await pulsante.click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(300);
  }
  await expect(minuti).toBeVisible();
});
