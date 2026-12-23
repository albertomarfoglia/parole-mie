/**
 * Esercizi della paziente (M1.3): Ascolta e scegli, Dillo tu con aiuti, «Ancora», pausa.
 * Le parole si creano dall'area caregiver con disegni originali (tests/fixtures/).
 */
import { expect, test, type Page } from '@playwright/test';
import { aggiungiParola, controllaBersagli, controllaNessunRosso, primoAccesso } from './supporto';

test.describe.configure({ mode: 'serial' });
test.setTimeout(120_000);

async function preparaParole(page: Page): Promise<void> {
  await primoAccesso(page);
  for (const [testo, foto] of [
    ['caffè', 'tazza.png'],
    ['pane', 'pane.png'],
    ['chiave', 'chiave.png'],
    ['mela', 'mela.png'],
  ] as const) {
    await aggiungiParola(page, testo, foto);
  }
  await page.goto('./#/');
  await expect(page.getByRole('button', { name: 'Allenati' })).toBeVisible();
}

test('sessione: Ascolta e scegli, poi Dillo tu con aiuti, Ancora e pausa', async ({ page }) => {
  await preparaParole(page);
  await page.getByRole('button', { name: 'Allenati' }).click();

  // Riscaldamento: 2 parole di Ascolta e scegli (livello 1: 2 foto).
  const parola = (n: number) => page.getByRole('img', { name: `Parola ${n} di 6` });
  for (let i = 0; i < 2; i++) {
    await expect(parola(i + 1)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ascolta', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Foto \d$/ })).toHaveCount(2);
    if (i === 0) {
      await controllaBersagli(page, 'Ascolta e scegli');
      await controllaNessunRosso(page, 'Ascolta e scegli');
    }
    await page.getByRole('button', { name: 'Foto 1' }).click();
    // Comunque vada, la foto giusta si illumina e si può andare avanti (FB-1, E5).
    await expect(page.locator('.carta.giusta')).toHaveCount(1);
    await controllaNessunRosso(page, 'Ascolta e scegli dopo la scelta');
    await page.getByRole('button', { name: 'Avanti' }).click();
  }

  // Dillo tu: tre aiuti in ordine, poi «Detta!».
  await expect(parola(3)).toBeVisible();
  await expect(page.getByRole('img', { name: 'Foto da nominare' })).toBeVisible();
  await controllaBersagli(page, 'Dillo tu');
  await controllaNessunRosso(page, 'Dillo tu');
  await page.getByRole('button', { name: 'Aiuto' }).click();
  await expect(page.getByTestId('aiuto-visibile')).toHaveAttribute('data-aiuti', '1');
  await expect(page.getByTestId('aiuto-visibile')).toContainText('…');
  await page.getByRole('button', { name: 'Altro aiuto' }).click();
  await page.getByRole('button', { name: 'Altro aiuto' }).click();
  await expect(page.getByTestId('aiuto-visibile')).toHaveAttribute('data-aiuti', '3');
  await expect(page.getByRole('button', { name: 'Altro aiuto' })).toHaveCount(0);
  await controllaBersagli(page, 'Dillo tu con aiuti');
  await page.getByRole('button', { name: 'Detta!' }).click();

  const risposta = page.getByTestId('risposta-giusta');
  await expect(risposta).toHaveAttribute('data-esito', 'said');
  await expect(risposta).toContainText('Brava!');
  await controllaBersagli(page, 'Risposta giusta');
  await controllaNessunRosso(page, 'Risposta giusta');
  await page.getByRole('button', { name: 'Avanti' }).click();

  // «Ancora»: la parola si vede comunque, con «Ci riproviamo insieme» (FB-1).
  await page.getByRole('button', { name: 'Ancora' }).click();
  await expect(risposta).toHaveAttribute('data-esito', 'again');
  await expect(risposta).toContainText('Ci riproviamo insieme');
  await controllaNessunRosso(page, 'Dopo «Ancora»');

  // Pausa in ogni momento (NAME-5).
  await page.getByRole('button', { name: 'Pausa' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await controllaBersagli(page, 'Pausa', '[role="dialog"]');
  await page.getByRole('button', { name: 'Riprendi' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Avanti' }).click();

  // Le ultime parole senza aiuti, fino alla chiusura.
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Detta!' }).click();
    await expect(risposta).toContainText('Senza aiuti: 1 giorni su 3');
    await page.getByRole('button', { name: 'Avanti' }).click();
  }
  await expect(page.getByText('Brava!')).toBeVisible();
  await page.getByRole('button', { name: 'Casa' }).click();
  await expect(page.getByRole('heading', { name: 'Ciao!' })).toBeVisible();

  // I tentativi sono registrati con esercizio, aiuti ed esito (NAME-4).
  const tentativi = await page.evaluate(
    () =>
      new Promise<{ exercise: string; hintsUsed: number; result: string; at: number }[]>(
        (risolvi) => {
          const apertura = indexedDB.open('parole-mie');
          apertura.onsuccess = () => {
            const richiesta = apertura.result
              .transaction('attempts')
              .objectStore('attempts')
              .getAll();
            richiesta.onsuccess = () => risolvi([...richiesta.result].sort((a, b) => a.at - b.at));
          };
        },
      ),
  );
  expect(tentativi.map((t) => t.exercise)).toEqual(['ASC', 'ASC', 'NOM', 'NOM', 'NOM', 'NOM']);
  expect(tentativi.slice(2).map((t) => [t.result, t.hintsUsed])).toEqual([
    ['said', 3],
    ['again', 0],
    ['said', 0],
    ['said', 0],
  ]);
});
