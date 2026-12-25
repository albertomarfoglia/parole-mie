import { expect, test } from '@playwright/test';
import { primoAccesso } from './supporto';

// La prima installazione scarica tutta la precache (con le voci delle parole di prova): con
// tutti i test in parallelo può superare i 30 s predefiniti.
test.setTimeout(120_000);

/** Attende che il service worker abbia finito la precache e controlli la pagina. */
async function installaApp(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Al primo avvio la pagina non è ancora controllata dal service worker (D4: niente
  // clientsClaim): come sul tablet, la riapertura successiva lo è.
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
}

test('si apre in modalità aereo dopo la prima installazione (PERF-1)', async ({
  page,
  context,
}) => {
  await installaApp(page);

  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'Ciao!' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Allenati' })).toBeVisible();
  // Il font arriva dalla cache, non dalla rete (PRIV-1, A11Y-3).
  await expect
    .poll(() =>
      page.evaluate(async () => {
        await document.fonts.ready;
        return document.fonts.check('700 28px "Atkinson Hyperlegible"');
      }),
    )
    .toBe(true);
});

test('non fa richieste verso altri domini (PRIV-1)', async ({ page, context, baseURL }) => {
  const origine = new URL(baseURL ?? '').origin;
  const esterne: string[] = [];
  context.on('request', (richiesta) => {
    const url = richiesta.url();
    if (url.startsWith('data:') || url.startsWith('blob:')) return;
    if (new URL(url).origin !== origine) esterne.push(url);
  });

  await installaApp(page);
  await page.waitForLoadState('networkidle');

  expect(esterne).toEqual([]);
});

test('i bersagli tattili misurano almeno 72 px e distano almeno 24 px (A11Y-2)', async ({
  page,
}) => {
  await page.goto('./');
  await expect(page.getByRole('button').first()).toBeVisible();

  const scatole = await page
    .locator('button, a[href], input, select, textarea, [role="button"]')
    .evaluateAll((elementi) =>
      elementi
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            nome: el.textContent?.trim() ?? el.tagName,
            x: r.x,
            y: r.y,
            w: r.width,
            h: r.height,
          };
        }),
    );

  expect(scatole.length).toBeGreaterThan(0);
  for (const s of scatole) {
    expect.soft(s.w, `larghezza di "${s.nome}"`).toBeGreaterThanOrEqual(72);
    expect.soft(s.h, `altezza di "${s.nome}"`).toBeGreaterThanOrEqual(72);
  }

  for (const [i, a] of scatole.entries()) {
    for (const b of scatole.slice(i + 1)) {
      const distanzaX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), 0);
      const distanzaY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h), 0);
      expect
        .soft(Math.max(distanzaX, distanzaY), `spazio tra "${a.nome}" e "${b.nome}"`)
        .toBeGreaterThanOrEqual(24);
    }
  }
});

test('le parole di prova si caricano in modalità aereo (PERF-1, PRIV-3)', async ({
  page,
  context,
}) => {
  // Convertire 240 immagini richiede ~20 s, di più con tutti i test in parallelo:
  // il limite predefinito di 30 s per test non basta.
  test.setTimeout(240_000);
  await installaApp(page);
  await context.setOffline(true);
  await page.reload();

  await primoAccesso(page);
  await page.getByRole('button', { name: 'Carica parole di prova' }).click();
  await expect(page.getByRole('status')).toHaveText('Parole di prova caricate: 240.', {
    timeout: 120_000,
  });
  await page.getByRole('button', { name: 'Esci' }).click();
  await page.getByRole('button', { name: 'Allenati' }).click();
  await expect(page.getByRole('button', { name: 'Foto 1' })).toBeVisible();
});
