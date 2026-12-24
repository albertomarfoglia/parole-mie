/**
 * Il mio cammino e lo sblocco delle fasi (M2.5, PATH-3): la paziente vede a che tappa è; la fase
 * successiva si apre solo con la conferma del caregiver.
 */
import { expect, test } from '@playwright/test';
import { controllaBersagli, controllaNessunRosso, digitaPin, primoAccesso } from './supporto';

test('Il mio cammino e la fase 2 aperta dal caregiver (PATH-3)', async ({ page }) => {
  await primoAccesso(page);
  await page.getByRole('button', { name: 'Esci' }).click();

  await page.getByRole('button', { name: 'Il mio cammino' }).click();
  await expect(page.getByRole('heading', { name: 'Il mio cammino' })).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toHaveAttribute('data-fase', '1');
  await expect(page.getByTestId('frase')).toHaveText('Ancora 20 parole per la prossima tappa');
  await controllaBersagli(page, 'Il mio cammino');
  await controllaNessunRosso(page, 'Il mio cammino');
  await page.getByRole('button', { name: 'Indietro' }).click();

  // Il caregiver apre la fase 2 prima della soglia, come deciso dal logopedista.
  await page.getByRole('button', { name: 'Area caregiver' }).click();
  await digitaPin(page, '2580');
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await expect(page.getByTestId('fase')).toContainText('Fase 1 · Le prime parole');
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Apri la fase 2 · Più canali' }).click();
  await expect(page.getByTestId('fase')).toContainText('Fase 2 · Più canali');
  // Gli esercizi della fase 2 si accendono da soli.
  for (const nome of ['Leggi e abbina', 'Scrivi', 'Componi']) {
    await expect(page.getByRole('checkbox', { name: nome })).toBeChecked();
  }
  await page.getByRole('button', { name: 'Esci' }).click();

  await page.getByRole('button', { name: 'Il mio cammino' }).click();
  await expect(page.locator('[data-fase="1"]')).toHaveClass(/fatta/);
  await expect(page.locator('[aria-current="step"]')).toHaveAttribute('data-fase', '2');
  await expect(page.getByTestId('frase')).toHaveText('Ancora 40 parole per la prossima tappa');
  await page.getByRole('button', { name: 'Allenati' }).click();
  await expect(page).toHaveURL(/#\/sessione$/);
});
