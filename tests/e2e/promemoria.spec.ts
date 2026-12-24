/**
 * Promemoria del giorno (FB-9, decisione H1): con l'app aperta all'ora scelta e nessuna pratica
 * oggi compare un invito gentile, una volta sola. L'orologio del browser parte alle 17:28.
 */
import { expect, test } from '@playwright/test';
import { controllaBersagli, controllaNessunRosso, primoAccesso } from './supporto';

test('all’ora scelta compare l’invito, una volta al giorno (FB-9)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-24T17:28:00') });
  await primoAccesso(page);
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  const promemoria = page.getByTestId('promemoria');
  await expect(promemoria).toContainText('app Orologio di Android');
  await promemoria.getByLabel('Ora del promemoria').fill('17:30');
  await expect(promemoria.getByRole('button', { name: 'Togli il promemoria' })).toBeVisible();

  await page.goto('./#/');
  await expect(page.getByRole('button', { name: 'Allenati' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Alle 17:30 l'invito arriva da solo, senza toccare niente.
  await page.clock.fastForward('02:30');
  const invito = page.getByRole('dialog', { name: 'È ora di allenarsi!' });
  await expect(invito).toBeVisible();
  await controllaBersagli(page, 'Promemoria', '[role="dialog"]');
  await controllaNessunRosso(page, 'Promemoria');
  await invito.getByRole('button', { name: 'Più tardi' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Già mostrato oggi: riaprendo l'app non torna.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Allenati' })).toBeVisible();
  await page.clock.fastForward('01:00');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
