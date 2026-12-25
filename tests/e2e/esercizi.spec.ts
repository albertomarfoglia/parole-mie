/**
 * Sessione completa della paziente (M1.3, M1.4, §13): riscaldamento con Ascolta e scegli,
 * Dillo tu con aiuti, «Ancora», pausa, chiusura in «Facile» (F1), fine sessione, home e progressi.
 * Le parole si creano dall'area caregiver con disegni originali (tests/fixtures/).
 */
import { expect, test, type Page } from '@playwright/test';
import { aggiungiParola, controllaBersagli, controllaNessunRosso, primoAccesso } from './supporto';

test.describe.configure({ mode: 'serial' });
test.setTimeout(120_000);

async function preparaParole(page: Page): Promise<void> {
  await primoAccesso(page);
  for (const [testo, foto] of [
    ['caffè', 'tazza.png'],
    ['pane', 'pane.png'],
    ['chiave', 'chiave.png'],
    ['mela', 'mela.png'],
  ] as const) {
    await aggiungiParola(page, testo, foto);
  }
  await page.goto('./#/');
  await expect(page.getByRole('button', { name: 'Allenati' })).toBeVisible();
}

test('sessione completa: riscaldamento, Dillo tu, chiusura facile e fine sessione', async ({
  page,
}) => {
  await preparaParole(page);
  await page.getByRole('button', { name: 'Allenati' }).click();

  // Breve schermata silenziosa prima della prima parola, senza numeri (PATH-2).
  await expect(page.getByText('Iniziamo!')).toBeVisible();
  await expect(page.getByTestId('inizio')).not.toContainText(/\d/);
  await controllaNessunRosso(page, 'Iniziamo');

  // 2 di riscaldamento + 4 del nucleo + 1 di chiusura (PATH-2, §7.2).
  // Riscaldamento: 2 parole di Ascolta e scegli (livello 1: 2 foto).
  const parola = (n: number) => page.getByRole('img', { name: `Parola ${n} di 7` });
  for (let i = 0; i < 2; i++) {
    await expect(parola(i + 1)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ascolta', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Foto \d$/ })).toHaveCount(2);
    if (i === 0) {
      await controllaBersagli(page, 'Ascolta e scegli');
      await controllaNessunRosso(page, 'Ascolta e scegli');
    }
    await page.getByRole('button', { name: 'Foto 1' }).click();
    // Comunque vada, la foto giusta si illumina e si può andare avanti (FB-1, E5).
    await expect(page.locator('.carta.giusta')).toHaveCount(1);
    await controllaNessunRosso(page, 'Ascolta e scegli dopo la scelta');
    await page.getByRole('button', { name: 'Avanti' }).click();
  }

  // Dillo tu: tre aiuti in ordine, poi «Detta!».
  await expect(parola(3)).toBeVisible();
  await expect(page.getByRole('img', { name: 'Foto da nominare' })).toBeVisible();
  await controllaBersagli(page, 'Dillo tu');
  await controllaNessunRosso(page, 'Dillo tu');
  await page.getByRole('button', { name: 'Aiuto' }).click();
  await expect(page.getByTestId('aiuto-visibile')).toHaveAttribute('data-aiuti', '1');
  await expect(page.getByTestId('aiuto-visibile')).toContainText('…');
  await page.getByRole('button', { name: 'Altro aiuto' }).click();
  await page.getByRole('button', { name: 'Altro aiuto' }).click();
  await expect(page.getByTestId('aiuto-visibile')).toHaveAttribute('data-aiuti', '3');
  await expect(page.getByRole('button', { name: 'Altro aiuto' })).toHaveCount(0);
  await controllaBersagli(page, 'Dillo tu con aiuti');
  await page.getByRole('button', { name: 'Detta!' }).click();

  const risposta = page.getByTestId('risposta-giusta');
  await expect(risposta).toHaveAttribute('data-esito', 'said');
  await expect(risposta).toContainText('Brava!');
  await controllaBersagli(page, 'Risposta giusta');
  await controllaNessunRosso(page, 'Risposta giusta');
  await page.getByRole('button', { name: 'Avanti' }).click();

  // «Ancora»: la parola si vede comunque, con «Ci riproviamo insieme» (FB-1).
  await expect(parola(4)).toBeVisible();
  await page.getByRole('button', { name: 'Ancora' }).click();
  await expect(risposta).toHaveAttribute('data-esito', 'again');
  await expect(risposta).toContainText('Ci riproviamo insieme');
  await controllaNessunRosso(page, 'Dopo «Ancora»');

  // Pausa in ogni momento (NAME-5).
  await page.getByRole('button', { name: 'Pausa' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await controllaBersagli(page, 'Pausa', '[role="dialog"]');
  await page.getByRole('button', { name: 'Riprendi' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Avanti' }).click();
  await expect(parola(5)).toBeVisible();

  // Le ultime parole del nucleo senza aiuti.
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Detta!' }).click();
    await expect(risposta).toContainText('Senza aiuti: 1 giorni su 3');
    await page.getByRole('button', { name: 'Avanti' }).click();
    await expect(parola(6 + i)).toBeVisible();
  }

  // Chiusura (FB-5, F1): una parola già detta, in «Facile», quindi con il modello già visibile.
  await expect(parola(7)).toBeVisible();
  await expect(page.getByTestId('aiuto-visibile')).toBeVisible();
  // In «Facile» ogni «Detta!» toglie un aiuto (E1), fino alla risposta giusta.
  for (let i = 0; i < 4 && (await risposta.count()) === 0; i++) {
    await page.getByRole('button', { name: 'Detta!' }).click();
    await page.waitForTimeout(300);
  }
  await expect(risposta).toHaveAttribute('data-esito', 'said');
  await page.getByRole('button', { name: 'Avanti' }).click();

  // Fine sessione (FB-4, FB-5): solo cose positive, mai errori.
  await expect(page.getByRole('heading', { name: 'Che bella sessione!' })).toBeVisible();
  await expect(page.getByTestId('minuti')).toContainText('di pratica');
  await expect(page.getByTestId('dette')).toContainText('2');
  await expect(page.getByTestId('dette')).toContainText('parole dette da sola');
  await expect(page.getByTestId('conquistate')).toHaveCount(0);
  await expect(page.getByTestId('meno-aiuti')).toHaveCount(0);
  await expect(page.getByText(/ancora|sbagli|errori/i)).toHaveCount(0);
  await controllaBersagli(page, 'Fine sessione');
  await controllaNessunRosso(page, 'Fine sessione');
  await page.getByRole('button', { name: 'Fine' }).click();

  // Home (HOME-1…3): saluto, anello del traguardo, giorni della settimana.
  await expect(page.getByRole('heading', { name: 'Ciao!' })).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Questa settimana' }).getByRole('listitem'),
  ).toHaveCount(7);
  await controllaBersagli(page, 'Home');
  await controllaNessunRosso(page, 'Home');

  // I miei progressi (PROG-1, PROG-2).
  await page.getByRole('button', { name: 'I miei progressi' }).click();
  await expect(page.getByRole('heading', { name: 'I miei progressi' })).toBeVisible();
  await expect(page.getByTestId('ore')).toContainText('su 50');
  await expect(page.getByTestId('conquistate')).toContainText('0');
  await controllaBersagli(page, 'Progressi');
  await controllaNessunRosso(page, 'Progressi');
  // Sullo smartphone l'album si apre a parte con «Album» (A11Y-9, decisione L1).
  const apriAlbum = page.getByRole('button', { name: 'Album', exact: true });
  const telefono = await apriAlbum.isVisible();
  if (telefono) await apriAlbum.click();
  // Album (PROG-4, H5): le parole non ancora conquistate ci sono, in grigio.
  await expect(page.getByTestId('album').getByRole('listitem')).toHaveCount(4);
  await expect(page.locator('[data-conquistata="false"]')).toHaveCount(4);
  if (telefono) {
    await controllaBersagli(page, 'Album');
    await page.getByRole('button', { name: 'Indietro' }).click();
    await expect(page.getByRole('heading', { name: 'I miei progressi' })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Indietro' }).click();
  await expect(page.getByRole('button', { name: 'Allenati' })).toBeVisible();

  // I tentativi sono registrati con esercizio, aiuti ed esito (NAME-4).
  const tentativi = await page.evaluate(
    () =>
      new Promise<
        { exercise: string; hintsUsed: number; result: string; hintMode: string; at: number }[]
      >((risolvi) => {
        const apertura = indexedDB.open('parole-mie');
        apertura.onsuccess = () => {
          const richiesta = apertura.result
            .transaction('attempts')
            .objectStore('attempts')
            .getAll();
          richiesta.onsuccess = () => risolvi([...richiesta.result].sort((a, b) => a.at - b.at));
        };
      }),
  );
  expect(tentativi.map((t) => t.exercise)).toEqual([
    'ASC',
    'ASC',
    'NOM',
    'NOM',
    'NOM',
    'NOM',
    'NOM',
  ]);
  expect(tentativi.slice(2, 6).map((t) => [t.result, t.hintsUsed])).toEqual([
    ['said', 3],
    ['again', 0],
    ['said', 0],
    ['said', 0],
  ]);
  expect(tentativi.at(-1)).toMatchObject({ result: 'said', hintMode: 'facile' });
});
