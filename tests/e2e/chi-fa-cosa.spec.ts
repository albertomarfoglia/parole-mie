/**
 * «Chi fa cosa» (EX-FRA, CARE-8, decisioni I3, I7): il caregiver crea una frase nella scheda
 * «Frasi», con le foto sbagliate che sceglie lui perché non ci siano dubbi; nella sessione, dopo
 * «Dillo tu», la paziente sceglie chi e cosa, senza errori, poi sente e dice la frase intera.
 */
import { expect, test, type Page } from '@playwright/test';
import {
  controllaBersagli,
  controllaNessunRosso,
  fixture,
  primoAccesso,
  registra,
} from './supporto';

test.setTimeout(150_000);

async function parola(page: Page, testo: string, foto: string, tipo: string): Promise<void> {
  await page.getByRole('button', { name: 'Nuova parola' }).click();
  await page.getByTestId('foto-galleria').setInputFiles(fixture(foto));
  await expect(page.getByLabel('Trascina la foto per centrarla').first()).toBeVisible();
  await page.getByLabel('Parola', { exact: true }).fill(testo);
  await page.getByLabel('Tipo').selectOption(tipo);
  await registra(page, 'Ascolta: Parola intera');
  await page.getByRole('button', { name: 'Salva parola' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: testo })).toBeVisible();
}

test('una frase del caregiver diventa «Chi fa cosa» nella sessione (EX-FRA)', async ({ page }) => {
  await primoAccesso(page);
  await parola(page, 'mamma', 'chiave.png', 'name');
  await parola(page, 'papà', 'mela.png', 'name');
  await parola(page, 'mangiare', 'tazza.png', 'verb');
  await parola(page, 'pane', 'pane.png', 'noun');
  await parola(page, 'chiave', 'chiave.png', 'noun');

  await page.getByRole('button', { name: 'Frasi' }).click();
  await expect(page.getByText(/Nessuna frase/)).toBeVisible();
  await page.getByRole('button', { name: 'Nuova frase' }).click();
  await page.getByRole('button', { name: 'Salva frase' }).click();
  await expect(page.getByText('Scegli l’azione.')).toBeVisible();
  await page.getByLabel('Chi la fa').selectOption({ label: 'mamma' });
  await page.getByLabel('Azione').selectOption({ label: 'mangiare' });
  await page.getByLabel('Su che cosa').selectOption({ label: 'pane' });
  await page.getByLabel(/^La frase/).fill('La mamma mangia il pane');
  await registra(page, 'Ascolta: Frase intera');
  // Senza foto sbagliate la frase non si salva: le sceglie il caregiver (I3).
  await page.getByRole('button', { name: 'Salva frase' }).click();
  await expect(page.getByText('Scegli almeno una foto sbagliata in «Non lo fa».')).toBeVisible();
  // Si sceglie la chiave: non mangia, e il pane non si mangia con la chiave.
  await page.getByLabel('Non lo fa 1').selectOption({ label: 'chiave' });
  await page.getByLabel('Non c’entra 1').selectOption({ label: 'chiave' });
  await page.getByRole('button', { name: 'Salva frase' }).click();
  await expect(page.getByText('La mamma mangia il pane')).toBeVisible();

  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await page.getByRole('checkbox', { name: 'Ascolta e scegli' }).uncheck();
  await page.getByRole('checkbox', { name: 'Chi fa cosa' }).check();
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();

  // Nucleo: «Dillo tu» su tutte le parole.
  const frase = page.getByRole('list', { name: 'Frase da comporre' });
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: 'Detta!' }).click();
    await page.getByRole('button', { name: 'Avanti' }).click();
  }

  // Chi fa cosa: 2 foto al livello 1; una sbagliata non viene accettata.
  await expect(frase).toBeVisible();
  await controllaBersagli(page, 'Chi fa cosa');
  await controllaNessunRosso(page, 'Chi fa cosa');
  const foto = page.locator('.scelta[data-parola]');
  await expect(foto).toHaveCount(2);
  // Tra le foto c'è solo quella sbagliata scelta dal caregiver, mai il papà.
  await expect(page.locator('.scelta[data-parola]').filter({ hasText: 'papà' })).toHaveCount(0);
  // La giusta si scopre toccando: se la prima è sbagliata, si illumina l'altra.
  await foto.first().click();
  const suggerita = page.locator('.scelta.suggerita');
  if ((await suggerita.count()) > 0) {
    await controllaNessunRosso(page, 'Chi fa cosa con la foto illuminata');
    await suggerita.click();
  }
  // Cosa: si tocca la prima, e se serve quella illuminata.
  await foto.first().click();
  if ((await suggerita.count()) > 0) await suggerita.click();

  await expect(page.getByTestId('frase-giusta')).toHaveText('La mamma mangia il pane');
  await expect(page.getByText(/errore|sbagli/i)).toHaveCount(0);
  await controllaBersagli(page, 'Chi fa cosa: dilla');
  await page.getByRole('button', { name: 'Detta!' }).click();
  await page.getByRole('button', { name: 'Avanti' }).click();

  // Il resto del secondo canale e la chiusura, poi la fine positiva (FB-5).
  const fine = page.getByRole('heading', { name: 'Che bella sessione!' });
  for (let i = 0; i < 20 && (await fine.count()) === 0; i++) {
    const tocca = (nome: string) =>
      page
        .getByRole('button', { name: nome })
        .click({ timeout: 2000 })
        .catch(() => undefined);
    if (await page.getByRole('button', { name: 'Avanti' }).isVisible()) await tocca('Avanti');
    else if (await page.getByRole('button', { name: 'Detta!' }).isVisible()) await tocca('Detta!');
    else await page.waitForTimeout(300);
  }
  await expect(fine).toBeVisible();
});
