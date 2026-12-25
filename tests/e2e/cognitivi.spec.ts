/**
 * Esercizi cognitivi nel riscaldamento (M2.4, M3.4, COG-SEQ, COG-ORD, COG-ASF, COG-NBK, COG-5,
 * decisioni H9, I5, I6, I7): si attivano solo dopo il parere del professionista e arrivano a
 * giorni alterni. La data del browser è fissata su un giorno cognitivo; con un solo esercizio
 * attivo tocca a lui, con «Ricorda la sequenza» e «Metti in ordine» si alternano.
 */
import { expect, test, type Page } from '@playwright/test';
import { apriScheda, controllaBersagli, controllaNessunRosso, primoAccesso } from './supporto';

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

async function preparaCognitivi(
  page: Page,
  giorno: string,
  esercizi: readonly [nome: string, codice: string][] = [
    ['Ricorda la sequenza', 'COG-SEQ'],
    ['Metti in ordine', 'COG-ORD'],
  ],
): Promise<void> {
  await page.clock.setFixedTime(new Date(`${giorno}T10:00:00`));
  await primoAccesso(page);
  await page.getByRole('button', { name: 'Carica parole di prova' }).click();
  // 240 immagini da convertire: con altri test in parallelo può volerci più di un minuto.
  await expect(page.getByRole('status')).toHaveText('Parole di prova caricate: 240.', {
    timeout: 120_000,
  });
  await apriScheda(page, 'Impostazioni');
  // Senza il parere del professionista gli esercizi cognitivi non si vedono (COG-5).
  await expect(page.getByRole('checkbox', { name: 'Ricorda la sequenza' })).toHaveCount(0);
  await page.getByRole('checkbox', { name: /parere favorevole/ }).check();
  for (const [nome] of esercizi) await page.getByRole('checkbox', { name: nome }).check();
  // I salvataggi vanno in fila: si aspetta che anche l'ultimo sia nella base dati.
  const ultimo = esercizi.at(-1)?.[1] ?? '';
  await expect.poll(() => eserciziSalvati(page)).toContain(ultimo);
  for (const [, codice] of esercizi) expect(await eserciziSalvati(page)).toContain(codice);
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

test('Ascolta e fermati: parte quando vuole lei, nessuna penalità (COG-ASF)', async ({ page }) => {
  await preparaCognitivi(page, '2026-12-25', [['Ascolta e fermati', 'COG-ASF']]);
  const ascolta = page.getByTestId('ascolta-fermati');
  await expect(ascolta).toHaveAttribute('data-fase', 'pronti');
  // La regola mostra 4 persone, fra cui tutte quelle che passeranno nella serie.
  const regola = page.locator('.regola .bersaglio .etichetta');
  await expect(regola).toHaveCount(4);
  const nellaRegola = await regola.allTextContents();
  await controllaBersagli(page, 'Ascolta e fermati');
  await controllaNessunRosso(page, 'Ascolta e fermati');
  await page.getByRole('button', { name: 'Ascolta', exact: true }).click();
  await expect(ascolta).toHaveAttribute('data-fase', 'ascolto');
  await controllaBersagli(page, 'Ascolta e fermati in ascolto');
  // Un tocco a caso non fa niente; la serie finisce da sola dopo 10 parole.
  await page.getByRole('button', { name: 'Eccola!' }).click();
  await expect(ascolta).toHaveAttribute('data-fase', 'fine', { timeout: 40_000 });
  await expect(page.getByText(/errore|sbagli/i)).toHaveCount(0);
  // I nomi passati senza tocco erano tutti nella regola (COG-ASF).
  const mancati = await page.locator('.mancati .etichetta').allTextContents();
  expect(mancati.length).toBeGreaterThan(0);
  for (const nome of mancati) expect(nellaRegola).toContain(nome);
  await controllaNessunRosso(page, 'Ascolta e fermati alla fine');
  await page.getByRole('button', { name: 'Avanti' }).click();
  // La serie dopo aspetta di nuovo che sia lei a partire.
  await expect(ascolta).toHaveAttribute('data-fase', 'pronti');
});

test('Era questa?: al suo ritmo, senza errori (COG-NBK)', async ({ page }) => {
  await preparaCognitivi(page, '2026-12-25', [['Era questa?', 'COG-NBK']]);
  const era = page.getByTestId('era-questa');
  const quadro = page.locator('.foto[data-foto]');
  for (let giro = 0; giro < 3; giro++) {
    await expect(era).toHaveAttribute('data-fase', 'guarda');
    let precedente = await quadro.getAttribute('data-foto');
    if (giro === 0) {
      await controllaBersagli(page, 'Era questa? da guardare');
      await controllaNessunRosso(page, 'Era questa?');
    }
    await page.getByRole('button', { name: 'Avanti' }).click();
    await expect(era).toHaveAttribute('data-fase', 'domanda');
    for (let i = 0; i < 12 && (await era.getAttribute('data-fase')) === 'domanda'; i++) {
      await expect(quadro).not.toHaveAttribute('data-foto', '');
      const attuale = await quadro.getAttribute('data-foto');
      if (giro === 0 && i === 0) await controllaBersagli(page, 'Era questa?');
      await page
        .getByRole('button', { name: attuale === precedente ? 'Uguale' : 'Diversa' })
        .click();
      precedente = attuale;
      await page.waitForTimeout(350);
    }
    await expect(era).toHaveAttribute('data-fase', 'fine');
    await page.getByRole('button', { name: 'Avanti' }).click();
  }
  await expect(page.getByRole('button', { name: 'Detta!' })).toBeVisible();
});
