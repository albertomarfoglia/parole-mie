/**
 * Agenda illustrata (COG-4, CARE-8, decisione I8): il caregiver aggiunge un impegno con ora,
 * foto e voce; sulla home la scheda «Oggi» mostra il prossimo e all'ora dell'impegno compare il
 * suo invito, una volta sola. L'orologio del browser parte giovedì 24 dicembre alle 15:58.
 */
import { expect, test } from '@playwright/test';
import {
  controllaBersagli,
  controllaNessunRosso,
  fixture,
  primoAccesso,
  registra,
} from './supporto';

test('un impegno dell’agenda compare sulla home e all’ora giusta (COG-4)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-24T15:58:00') });
  await primoAccesso(page);

  await page.getByRole('button', { name: 'Agenda' }).click();
  await expect(page.getByText('Nessun impegno.')).toBeVisible();
  await page.getByRole('button', { name: 'Nuovo impegno' }).click();
  await page.getByRole('button', { name: 'Salva impegno' }).click();
  await expect(page.getByText('Scrivi che cosa c’è da fare.')).toBeVisible();
  await expect(page.getByText('Scegli almeno un giorno della settimana.')).toBeVisible();

  await page.getByLabel(/^Che cosa/).fill('Logopedista');
  await page.getByLabel('Ora', { exact: true }).fill('16:00');
  await page.getByRole('checkbox', { name: 'Gio' }).check();
  await page.getByTestId('foto-impegno').setInputFiles(fixture('tazza.png'));
  await registra(page, 'Ascolta: La tua voce');
  await page.getByRole('button', { name: 'Salva impegno' }).click();
  await expect(page.getByText('Logopedista')).toBeVisible();
  await expect(page.getByText('Gio', { exact: true })).toBeVisible();

  await page.goto('./#/');
  const oggi = page.getByTestId('prossimo-impegno');
  await expect(oggi).toContainText('Oggi · 16:00');
  await expect(oggi).toContainText('Logopedista');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await controllaBersagli(page, 'Home con agenda');

  // Alle 16:00 l'invito arriva da solo, con una sola azione.
  await page.clock.fastForward('02:30');
  const invito = page.getByRole('dialog', { name: 'Logopedista' });
  await expect(invito).toBeVisible();
  await expect(invito).toContainText('16:00');
  await controllaBersagli(page, 'Invito agenda', '[role="dialog"]');
  await controllaNessunRosso(page, 'Invito agenda');
  await invito.getByRole('button', { name: 'Va bene' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Già annunciato oggi: riaprendo l'app non torna.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Allenati' })).toBeVisible();
  await page.clock.fastForward('01:00');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
