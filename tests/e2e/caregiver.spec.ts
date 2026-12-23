import { expect, test, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const FOTO = fileURLToPath(new URL('../fixtures/tazza.png', import.meta.url));

async function digitaPin(page: Page, pin: string): Promise<void> {
  for (const c of pin) await page.getByRole('button', { name: c, exact: true }).click();
}

async function registra(page: Page, nomeAscolta: string): Promise<void> {
  await page.getByRole('button', { name: 'Registra', exact: true }).first().click();
  const ferma = page.getByRole('button', { name: 'Ferma' });
  await expect(ferma).toBeVisible();
  await page.waitForTimeout(1200);
  await ferma.click();
  await expect(page.getByRole('button', { name: nomeAscolta })).toBeVisible();
}

test('la paziente che entra per sbaglio torna indietro con un tocco', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Area caregiver' }).click();
  await expect(page.getByText('Scegli un PIN di 4 cifre')).toBeVisible();
  await page.getByRole('button', { name: 'Indietro' }).click();
  await expect(page.getByRole('heading', { name: 'Ciao!' })).toBeVisible();
});

test('il caregiver sceglie il PIN e aggiunge una parola completa (CARE-1, CARE-2, §13)', async ({
  page,
}) => {
  await page.goto('./#/caregiver');

  // Primo accesso: PIN scritto due volte; poi i temi di partenza (C4).
  await digitaPin(page, '2580');
  await expect(page.getByText('Scrivi di nuovo il PIN')).toBeVisible();
  await digitaPin(page, '2580');
  await expect(page.getByRole('heading', { name: 'Parole' })).toBeVisible();
  await expect(page.getByText('Nessuna parola')).toBeVisible();

  await page.getByRole('button', { name: 'Nuova parola' }).click();
  await page.getByTestId('foto-galleria').setInputFiles(FOTO);
  await expect(page.getByLabel('Trascina la foto per centrarla').first()).toBeVisible();

  await page.getByLabel('Parola', { exact: true }).fill('caffè');
  await expect(page.getByRole('button', { name: 'caf', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'fè', exact: true })).toBeVisible();
  await expect(page.getByLabel('Tema')).toHaveValue(/.+/);

  await registra(page, 'Ascolta: Parola intera');
  await registra(page, 'Ascolta: Sillaba iniziale «caf»');

  await page.getByRole('button', { name: 'Salva parola' }).click();
  await expect(page.getByRole('heading', { name: 'Parole' })).toBeVisible();
  const carta = page.getByRole('listitem').filter({ hasText: 'caffè' });
  await expect(carta).toContainText('Famiglia');
  await expect(carta).toContainText('Gradino 1 · Ascolta e scegli');

  // Dopo una riapertura serve di nuovo il PIN, e la parola è ancora lì.
  await page.reload();
  await expect(page.getByText('Inserisci il PIN')).toBeVisible();
  await digitaPin(page, '1111');
  await expect(page.getByRole('alert')).toHaveText('PIN non corretto. Riprova.');
  await digitaPin(page, '2580');
  await expect(page.getByRole('listitem').filter({ hasText: 'caffè' })).toBeVisible();

  // Le sillabe salvate sono quelle proposte, e il file della foto è un WebP quadrato.
  await page.getByRole('button', { name: /caffè/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Modifica parola' })).toBeVisible();
  const foto = await page.evaluate(async () => {
    const img = document.querySelector('img');
    if (!img) return undefined;
    await img.decode();
    const blob = await (await fetch(img.src)).blob();
    return { tipo: blob.type, l: img.naturalWidth, a: img.naturalHeight };
  });
  expect(foto).toEqual({ tipo: 'image/webp', l: 900, a: 900 });
});
