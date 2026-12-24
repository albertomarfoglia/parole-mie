/**
 * Editor delle sequenze nell'area caregiver (M2.4, COG-3): nome, 3–5 passi con foto, una o due
 * parole e la voce; i passi si spostano con «su» e «giù».
 */
import { expect, test } from '@playwright/test';
import { fixture, primoAccesso } from './supporto';

test.setTimeout(120_000);

test('crea, modifica ed elimina una sequenza (COG-3)', async ({ page }) => {
  await primoAccesso(page);
  await page.getByRole('button', { name: 'Sequenze' }).click();
  await expect(page.getByText(/Nessuna sequenza/)).toBeVisible();
  await page.getByRole('button', { name: 'Nuova sequenza' }).click();

  // Senza nome e senza foto il salvataggio spiega cosa manca.
  await page.getByRole('button', { name: 'Salva sequenza' }).click();
  await expect(page.getByRole('alert')).toContainText('Scrivi il nome dell’attività.');
  await expect(page.getByRole('alert')).toContainText('Il passo 1 non ha la foto.');

  await page.getByLabel('Nome dell’attività').fill('Colazione');
  const passi = [
    ['tazza.png', 'Il caffè'],
    ['pane.png', 'Il pane'],
    ['mela.png', 'La mela matura rossa'],
  ] as const;
  for (const [i, [foto, parole]] of passi.entries()) {
    await page.getByTestId(`foto-passo-${i + 1}`).setInputFiles(fixture(foto));
    await page.getByLabel(new RegExp(`^Passo ${i + 1} · `)).fill(parole);
  }
  // La foto si prepara sul tablet: si salva quando le miniature ci sono tutte.
  await expect(page.locator('.miniatura')).toHaveCount(3);
  await page.getByRole('button', { name: 'Salva sequenza' }).click();
  await expect(page.getByRole('alert')).toHaveText('Il passo 3 ha più di due parole.');
  await page.getByLabel(/^Passo 3 · /).fill('La mela');

  // La mela va prima del pane.
  await page.getByRole('button', { name: 'Sposta su (Passo 3)' }).click();
  await expect(page.getByLabel(/^Passo 2 · /)).toHaveValue('La mela');
  await page.getByRole('button', { name: 'Salva sequenza' }).click();

  const scheda = page.getByRole('listitem').filter({ hasText: 'Colazione' });
  await expect(scheda).toContainText('3 passi');
  await scheda.getByRole('button').click();
  await expect(page.getByLabel(/^Passo 2 · /)).toHaveValue('La mela');
  await page.getByRole('button', { name: 'Aggiungi un passo' }).click();
  await page.getByTestId('foto-passo-4').setInputFiles(fixture('chiave.png'));
  await page.getByLabel(/^Passo 4 · /).fill('Si esce');
  await expect(page.locator('.miniatura')).toHaveCount(4);
  await page.getByRole('button', { name: 'Salva sequenza' }).click();
  await expect(scheda).toContainText('4 passi');

  await scheda.getByRole('button').click();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Elimina sequenza' }).click();
  await expect(page.getByText(/Nessuna sequenza/)).toBeVisible();
});
