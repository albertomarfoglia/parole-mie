/**
 * Fine sessione di M2.5: figurina nuova, sorpresa del caregiver al quarto giorno della settimana
 * (FB-7, decisione H7) e termometro dell'umore con le tre faccine (FB-8, decisione H8).
 * Le sessioni dei giorni prima si scrivono direttamente in IndexedDB; l'orologio del browser
 * parte da giovedì 24 dicembre 2026 e scorre. In fondo, il report per il logopedista (CARE-6).
 */
import { expect, test, type Page } from '@playwright/test';
import {
  aggiungiParola,
  controllaBersagli,
  controllaNessunRosso,
  digitaPin,
  fixture,
  primoAccesso,
} from './supporto';

test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

const ORA = (giorno: string, ore = 10) => new Date(`${giorno}T${ore}:00:00`).getTime();

/** Lunedì, martedì e mercoledì con 10 minuti; giovedì mattina 4 minuti e 59 secondi. */
async function scriviSessioniPrima(page: Page): Promise<void> {
  const sessioni = [
    { id: 'e2e-lun', startedAt: ORA('2026-12-21'), activeMs: 600_000, mood: 1 },
    { id: 'e2e-mar', startedAt: ORA('2026-12-22'), activeMs: 600_000, mood: 1 },
    { id: 'e2e-mer', startedAt: ORA('2026-12-23'), activeMs: 600_000, mood: 1 },
    { id: 'e2e-gio', startedAt: ORA('2026-12-24', 8), activeMs: 299_000 },
  ].map((s) => ({ ...s, endedAt: s.startedAt + s.activeMs, exercises: ['NOM'] }));
  await page.evaluate(
    (righe) =>
      new Promise<void>((risolvi, rifiuta) => {
        const r = indexedDB.open('parole-mie');
        r.onsuccess = () => {
          const tx = r.result.transaction('sessions', 'readwrite');
          for (const s of righe) tx.objectStore('sessions').put(s);
          tx.oncomplete = () => {
            r.result.close();
            risolvi();
          };
          tx.onerror = () => rifiuta(tx.error);
        };
      }),
    sessioni,
  );
}

function sessioneDiOggi(page: Page): Promise<{ mood?: number; surprises: { shownAt?: number }[] }> {
  return page.evaluate(
    () =>
      new Promise((risolvi) => {
        const r = indexedDB.open('parole-mie');
        r.onsuccess = () => {
          const tx = r.result.transaction(['sessions', 'settings']);
          const s = tx.objectStore('sessions').getAll();
          const i = tx.objectStore('settings').getAll();
          tx.oncomplete = () => {
            const oggi = (s.result as { id: string; startedAt: number; mood?: number }[])
              .filter((x) => !x.id.startsWith('e2e-'))
              .at(-1);
            const imp = (i.result as { surprises?: { shownAt?: number }[] }[])[0];
            r.result.close();
            risolvi({
              ...(oggi?.mood === undefined ? {} : { mood: oggi.mood }),
              surprises: imp?.surprises ?? [],
            });
          };
        };
      }),
  );
}

test('quarto giorno: sorpresa, figurina e faccine a fine sessione (FB-7, FB-8)', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-24T10:00:00') });
  await primoAccesso(page);
  for (const [testo, foto] of [
    ['caffè', 'tazza.png'],
    ['pane', 'pane.png'],
    ['chiave', 'chiave.png'],
    ['mela', 'mela.png'],
  ] as const) {
    await aggiungiParola(page, testo, foto);
  }
  await scriviSessioniPrima(page);

  // Il caregiver aggiunge una foto di sorpresa e vede l'avviso sull'umore (H8).
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  const umore = page.getByTestId('umore');
  await expect(umore.getByTestId('umore-basso')).toContainText('medico o il logopedista');
  await expect(umore.getByRole('img', { name: 'Giù' })).toHaveCount(3);
  const sorprese = page.getByTestId('sorprese');
  await sorprese.getByTestId('sorpresa-foto').setInputFiles(fixture('mela.png'));
  await expect(sorprese.getByText('Deve ancora arrivare')).toHaveCount(1);
  await expect.poll(async () => (await sessioneDiOggi(page)).surprises.length).toBe(1);

  await page.goto('./#/');
  await page.getByRole('button', { name: 'Allenati' }).click();
  await expect(page.getByTestId('inizio')).toBeVisible();

  // Sessione qualsiasi: si sceglie la prima foto o si dice «Detta!». Tra un tocco e l'altro
  // passano 40 secondi, così la sessione supera il minuto di pratica che manca a oggi.
  const titolo = page.getByRole('heading', { name: 'Che bella sessione!' });
  for (let i = 0; i < 40 && !(await titolo.isVisible()); i++) {
    await page.clock.fastForward(40_000);
    const avanti = page.getByRole('button', { name: 'Avanti' });
    const detta = page.getByRole('button', { name: 'Detta!' });
    const foto = page.getByRole('button', { name: 'Foto 1' });
    // La schermata può cambiare tra il controllo e il tocco: se il pulsante non c'è più, si
    // passa al giro dopo invece di aspettarlo.
    const tocca = (l: typeof avanti) => l.click({ timeout: 3000 }).catch(() => undefined);
    if (await avanti.isVisible()) await tocca(avanti);
    else if (await detta.isVisible()) await tocca(detta);
    else if (await foto.isVisible()) await tocca(foto);
  }
  await expect(titolo).toBeVisible();

  // La sorpresa arriva e si segna come arrivata: non tornerà.
  await expect(page.getByTestId('sorpresa')).toHaveAttribute('data-tipo', 'image');
  await expect(page.getByTestId('sorpresa').locator('img')).toBeVisible();
  await expect.poll(async () => (await sessioneDiOggi(page)).surprises[0]?.shownAt).toBeTruthy();

  // Tre faccine, nessuna rossa; la scelta si salva sulla sessione.
  const faccine = page.getByRole('group', { name: 'Come ti senti?' });
  await expect(faccine.getByRole('button')).toHaveCount(3);
  await controllaBersagli(page, 'Fine sessione con faccine');
  await controllaNessunRosso(page, 'Fine sessione con faccine');
  await faccine.getByRole('button', { name: 'Bene' }).click();
  await expect(faccine.getByRole('button', { name: 'Bene' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(async () => (await sessioneDiOggi(page)).mood).toBe(3);
  await page.getByRole('button', { name: 'Fine' }).click();
  await expect(page.getByRole('button', { name: 'Allenati' })).toBeVisible();

  // Nel caregiver la sorpresa risulta arrivata.
  await page.goto('./#/caregiver/impostazioni');
  await digitaPin(page, '2580');
  await page.getByRole('button', { name: 'Impostazioni' }).click();
  await expect(page.getByTestId('sorprese').getByText(/^Arrivata il 24 dicembre/)).toBeVisible();

  // Report per il logopedista (CARE-6): settimane, parole e CSV; nessun cognitivo svolto.
  await page.getByRole('button', { name: 'Report' }).click();
  const settimane = page.getByTestId('report-settimane');
  await expect(settimane.getByRole('row')).toHaveCount(2);
  await expect(settimane.getByRole('row').nth(1)).toContainText('2026-12-21');
  await expect(page.getByTestId('report-parole').getByRole('row').first()).toContainText(
    'Accuratezza senza aiuti',
  );
  await expect(page.getByTestId('report-cognitivi')).toContainText('non sono un test');
  const download = page.waitForEvent('download');
  await settimane.getByRole('button', { name: 'Scarica CSV' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('parole-mie-settimane-2026-12-24.csv');
  const testo = await (await file.createReadStream()).toArray();
  const csv = Buffer.concat(testo).toString('utf8');
  expect(csv.split('\r\n')[0]).toContain('Settimana dal;Minuti;Giorni di pratica');
  expect(csv.split('\r\n')[1]).toMatch(/^2026-12-21;\d+;4;/);
});
