/**
 * Esercizi cognitivi nel riscaldamento (M2.4, COG-SEQ, COG-ORD, COG-5, decisione H9): si
 * attivano solo dopo il parere del professionista e arrivano a giorni alterni. La data del
 * browser è fissata su un giorno con «Ricorda la sequenza» e su uno con «Metti in ordine».
 */
import { expect, test, type Page } from '@playwright/test';
import { controllaBersagli, controllaNessunRosso, primoAccesso } from './supporto';

test.setTimeout(240_000);
test.describe.configure({ mode: 'serial' });

/** Esercizi attivi letti direttamente da IndexedDB. */
function eserciziSalvati(page: Page): Promise<string[]> {
  return page.evaluate(
    () =>
      new Promise<string[]>((risolvi) => {
        const r = indexedDB.open('parole-mie');
        r.onsuccess = () => {
          const g = r.result.transaction('settings').objectStore('settings').getAll();
          g.onsuccess = () => {
            const s = (g.result as { enabledExercises?: string[] }[])[0];
            r.result.close();
            risolvi(s?.enabledExercises ?? []);
          };
        };
      }),
  );
}

async function preparaCognitivi(page: Page, giorno: string): Promise<void> {
  await page.clock.setFixedTime(new Date(`${giorno}T10:00:00`));
  await primoAccesso(page);
  await page.getByRole('button', { name: 'Carica parole di prova' }).click();
  // 80 immagini da convertire: con altri test in parallelo può volerci più di un minuto.
  await expect(page.getByRole('status')).toHaveText('Parole di prova caricate: 80.', {
    timeout: 120_000,
  });
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  // Senza il parere del professionista gli esercizi cognitivi non si vedono (COG-5).
  await expect(page.getByRole('checkbox', { name: 'Ricorda la sequenza' })).toHaveCount(0);
  await page.getByRole('checkbox', { name: /parere favorevole/ }).check();
  await page.getByRole('checkbox', { name: 'Ricorda la sequenza' }).check();
  await page.getByRole('checkbox', { name: 'Metti in ordine' }).check();
  // I salvataggi vanno in fila: si aspetta che anche l'ultimo sia nella base dati.
  await expect.poll(() => eserciziSalvati(page)).toContain('COG-ORD');
  expect(await eserciziSalvati(page)).toContain('COG-SEQ');
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();
}

test('Ricorda la sequenza: guarda, tocca, rivedi senza penalità (COG-SEQ)', async ({ page }) => {
  await preparaCognitivi(page, '2026-12-25');
  const ricorda = page.getByTestId('ricorda');
  for (let giro = 0; giro < 4; giro++) {
    await expect(ricorda).toHaveAttribute('data-fase', 'tocca', { timeout: 15_000 });
    if (giro === 0) {
      await controllaBersagli(page, 'Ricorda la sequenza');
      await controllaNessunRosso(page, 'Ricorda la sequenza');
      // «Rivedi» rimostra la sequenza e poi si torna a toccare.
      await page.getByRole('button', { name: 'Rivedi' }).click();
      await expect(ricorda).toHaveAttribute('data-fase', 'mostra');
      await expect(ricorda).toHaveAttribute('data-fase', 'tocca', { timeout: 15_000 });
    }
    // Tocca una foto libera; se non è quella giusta, si illumina la giusta (H3).
    for (let i = 0; i < 8 && (await ricorda.getAttribute('data-fase')) === 'tocca'; i++) {
      const suggerita = page.locator('.carta.suggerita');
      if (await suggerita.count()) await suggerita.click();
      else await page.locator('.carta:not(.toccata)').first().click();
    }
    await expect(ricorda).toHaveAttribute('data-fase', 'fine');
    await expect(page.getByText(/errore|sbagli/i)).toHaveCount(0);
    await page.getByRole('button', { name: 'Avanti' }).click();
  }
  // Dopo il riscaldamento cognitivo arriva «Dillo tu».
  await expect(page.getByRole('button', { name: 'Detta!' })).toBeVisible();
});

test('Metti in ordine: il primo passo è già al suo posto (COG-ORD)', async ({ page }) => {
  await preparaCognitivi(page, '2026-12-27');
  const ordine = page.getByTestId('ordine');
  await expect(ordine).toHaveAttribute('data-fase', 'scegli');
  const caselle = page.getByRole('list', { name: 'Sequenza in ordine' }).getByRole('listitem');
  await expect(caselle.first()).toHaveClass(/messa/);
  await controllaBersagli(page, 'Metti in ordine');
  await controllaNessunRosso(page, 'Metti in ordine');
  for (let giro = 0; giro < 2; giro++) {
    for (let i = 0; i < 10 && (await ordine.getAttribute('data-fase')) === 'scegli'; i++) {
      const suggerita = page.locator('.scelta.suggerita');
      if (await suggerita.count()) await suggerita.click();
      else await page.locator('.scelta').first().click();
    }
    await expect(ordine).toHaveAttribute('data-fase', 'fine');
    await expect(page.locator('.casella.messa')).toHaveCount(4);
    await page.getByRole('button', { name: 'Avanti' }).click();
  }
  await expect(page.getByRole('button', { name: 'Detta!' })).toBeVisible();
});
