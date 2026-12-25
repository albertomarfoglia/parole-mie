/**
 * Schermate della guida del caregiver (CARE-9, decisione K2), fatte con il pacchetto di prova.
 * Non è un test: gira solo con `npm run guida:foto`, che le salva in WebP in
 * `src/assets/guida/`. Il browser le riduce e le converte, senza dipendenze nuove.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { primoAccesso } from './supporto';

const CARTELLA = 'src/assets/guida';
const LARGHEZZA = 800;

test.skip(!process.env['GUIDA_FOTO'], 'solo con npm run guida:foto');
test.setTimeout(300_000);

async function foto(page: Page, nome: string): Promise<void> {
  await page.waitForTimeout(600);
  const png = (await page.screenshot()).toString('base64');
  const webp = await page.evaluate(
    async ({ png, larghezza }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${png}`;
      await img.decode();
      const tela = document.createElement('canvas');
      tela.width = larghezza;
      tela.height = Math.round((img.height * larghezza) / img.width);
      const ctx = tela.getContext('2d');
      if (!ctx) throw new Error('niente canvas');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, tela.width, tela.height);
      return tela.toDataURL('image/webp', 0.8).split(',')[1] ?? '';
    },
    { png, larghezza: LARGHEZZA },
  );
  writeFileSync(`${CARTELLA}/${nome}.webp`, Buffer.from(webp, 'base64'));
}

/** Qualche parola già conquistata, così l'album e il cammino si vedono come dopo un mese. */
async function conquista(page: Page, quante: number): Promise<void> {
  await page.evaluate(async (n) => {
    const db = await new Promise<IDBDatabase>((ok, ko) => {
      const r = indexedDB.open('parole-mie');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    const parole = await new Promise<{ id: string; text: string }[]>((ok) => {
      const g = db.transaction('words').objectStore('words').getAll();
      g.onsuccess = () => ok(g.result as { id: string; text: string }[]);
    });
    const giorni = ['2026-12-01', '2026-12-03', '2026-12-05'];
    const tx = db.transaction('wordProgress', 'readwrite');
    for (const p of parole.slice(0, n)) {
      tx.objectStore('wordProgress').put({
        wordId: p.id,
        box: 4,
        dueAt: Date.now() + 7 * 86_400_000,
        daysSaidUnaided: giorni,
        ladderStep: 2,
      });
    }
    await new Promise((ok) => (tx.oncomplete = ok));
    db.close();
  }, quante);
}

test('schermate della guida', async ({ page }, info) => {
  test.skip(info.project.name !== 'tablet-orizzontale', 'una sola volta, in orizzontale');
  mkdirSync(CARTELLA, { recursive: true });

  await primoAccesso(page);
  await page.getByRole('button', { name: 'Carica parole di prova' }).click();
  await expect(page.getByRole('status')).toHaveText(/caricate: 240/, { timeout: 120_000 });
  await page.waitForTimeout(1500);
  await foto(page, 'parole');

  await page.getByRole('button', { name: 'Nuova parola' }).first().click();
  await foto(page, 'editor-parola');

  await page.goto('./#/caregiver/frasi');
  await page.locator('button.apri').first().click();
  await expect(page.getByRole('heading', { name: 'Modifica frase' })).toBeVisible();
  await foto(page, 'frase');

  await page.goto('./#/caregiver/impostazioni');
  await page.getByRole('textbox', { name: 'Nome' }).fill('Anna');
  await page.getByRole('textbox', { name: 'Nome' }).blur();
  page.on('dialog', (d) => void d.accept());
  for (const fase of ['2 · Più canali', '3 · Verbi e frasi']) {
    await page.getByRole('button', { name: `Apri la fase ${fase}` }).click();
    await expect(page.getByTestId('fase')).toContainText(`Fase ${fase}`);
  }
  await page.getByTestId('scelta-esercizio').check();
  await page.evaluate(() => scrollTo(0, 0));
  await foto(page, 'impostazioni');

  await page
    .locator('legend', { hasText: 'Riconoscimento vocale' })
    .evaluate((e) => e.scrollIntoView());
  await page.evaluate(() => scrollBy(0, -100));
  await foto(page, 'riconoscimento');

  await page.goto('./#/caregiver/report');
  await foto(page, 'report');

  await conquista(page, 24);
  await page.goto('./#/');
  await expect(page.getByRole('button', { name: 'Allenati' })).toBeVisible();
  await foto(page, 'home');
  await page.goto('./#/progressi');
  await foto(page, 'album');
  await page.goto('./#/cammino');
  await foto(page, 'cammino');

  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();
  await expect(page.getByTestId('gruppi')).toBeVisible();
  await foto(page, 'scelta');

  // Una sessione «Parole»: il riscaldamento, poi «Dillo tu» con gli aiuti e la risposta giusta.
  await page.getByTestId('gruppi').getByRole('button', { name: 'Parole' }).click();
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Foto 1' }).click();
    await page.getByRole('button', { name: 'Avanti' }).click();
  }
  await expect(page.getByRole('button', { name: 'Detta!' })).toBeVisible();
  // I coriandoli del riscaldamento devono essere finiti.
  await page.waitForTimeout(3000);
  await foto(page, 'dillo-tu');
  await page.getByRole('button', { name: 'Aiuto' }).click();
  await page.getByRole('button', { name: 'Altro aiuto' }).click();
  await foto(page, 'aiuto');
  await page.getByRole('button', { name: 'Detta!' }).click();
  await expect(page.getByTestId('risposta-giusta')).toBeVisible();
  await foto(page, 'risposta');
});
