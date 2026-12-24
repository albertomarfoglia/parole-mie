/**
 * Scelta dell'esercizio (HOME-5, decisione K1): spenta di base; se il caregiver la accende,
 * «Allenati» mostra «Tutto» e i gruppi con esercizi accesi e contenuti pronti, e la sessione
 * ha solo gli esercizi del gruppo scelto.
 */
import { expect, test, type Page } from '@playwright/test';
import { testi } from '../../src/i18n/it';
import { controllaBersagli, controllaNessunRosso, primoAccesso } from './supporto';

test.setTimeout(240_000);

const FRASE_DA_COMPORRE = testi.esercizi.fraseDaComporre;

async function salvato(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      new Promise<boolean>((risolvi) => {
        const r = indexedDB.open('parole-mie');
        r.onsuccess = () => {
          const g = r.result.transaction('settings').objectStore('settings').get('main');
          g.onsuccess = () => {
            risolvi(
              Boolean((g.result as { exerciseChoice?: boolean } | undefined)?.exerciseChoice),
            );
            r.result.close();
          };
        };
      }),
  );
}

test('con la scelta accesa, la paziente sceglie «Frasi» o «Memoria» (HOME-5)', async ({ page }) => {
  await primoAccesso(page);
  await page.getByRole('button', { name: 'Carica parole di prova' }).click();
  await expect(page.getByRole('status')).toHaveText('Parole di prova caricate: 158.', {
    timeout: 120_000,
  });
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  page.on('dialog', (d) => void d.accept());
  for (const fase of ['2 · Più canali', '3 · Verbi e frasi']) {
    await page.getByRole('button', { name: `Apri la fase ${fase}` }).click();
    await expect(page.getByTestId('fase')).toContainText(`Fase ${fase}`);
  }
  await page.getByRole('checkbox', { name: /parere favorevole/ }).check();
  await page.getByRole('checkbox', { name: 'Ricorda la sequenza' }).check();
  await page.getByTestId('scelta-esercizio').check();
  await expect.poll(() => salvato(page)).toBe(true);

  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();
  await expect(page.getByRole('heading', { name: 'Che cosa facciamo?' })).toBeVisible();
  const gruppi = page.getByTestId('gruppi');
  // Fase 3: niente dialoghi (arrivano con la fase 4).
  await expect(gruppi.getByRole('button')).toHaveText([
    'Tutto',
    'Parole',
    'Leggi e scrivi',
    'Frasi',
    'Memoria',
  ]);
  await controllaBersagli(page, 'Scelta dell’esercizio');
  await controllaNessunRosso(page, 'Scelta dell’esercizio');
  const scorre = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  expect(scorre, 'la scelta dell’esercizio non scorre').toBeLessThanOrEqual(0);

  // «Frasi»: la sessione comincia con «Chi fa cosa».
  await gruppi.getByRole('button', { name: 'Frasi' }).click();
  await expect(page).toHaveURL(/#\/gruppo\/frasi$/);
  await expect(page.getByRole('list', { name: FRASE_DA_COMPORRE })).toBeVisible({
    timeout: 15_000,
  });
  // EX-5: l'azione al centro ha il segno, le persone e gli oggetti no.
  await expect(page.getByTestId('segno-azione')).toHaveCount(1);

  // «Memoria»: la sessione comincia con «Ricorda la sequenza», in viola.
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();
  await gruppi.getByRole('button', { name: 'Memoria' }).click();
  await expect(page).toHaveURL(/#\/gruppo\/memoria$/);
  await expect(page.getByTestId('ricorda')).toBeVisible({ timeout: 15_000 });
});
