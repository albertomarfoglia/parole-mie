/** Passi comuni dei test end-to-end: PIN, registrazione con il microfono finto, parole. */
import { expect, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

export function fixture(nome: string): string {
  return fileURLToPath(new URL(`../fixtures/${nome}`, import.meta.url));
}

export async function digitaPin(page: Page, pin: string): Promise<void> {
  for (const c of pin) await page.getByRole('button', { name: c, exact: true }).click();
}

/** Registra con il microfono finto di Chromium (un segnale continuo) per circa 1 s. */
export async function registra(page: Page, nomeAscolta: string | RegExp): Promise<void> {
  await page.getByRole('button', { name: 'Registra', exact: true }).first().click();
  const ferma = page.getByRole('button', { name: 'Ferma' });
  await expect(ferma).toBeVisible();
  await page.waitForTimeout(1200);
  await ferma.click();
  await expect(page.getByRole('button', { name: nomeAscolta })).toBeVisible();
}

/** Primo accesso all'area caregiver: sceglie il PIN e arriva all'elenco delle parole. */
export async function primoAccesso(page: Page, pin = '2580'): Promise<void> {
  await page.goto('./#/caregiver');
  await digitaPin(page, pin);
  await expect(page.getByText('Scrivi di nuovo il PIN')).toBeVisible();
  await digitaPin(page, pin);
  await expect(page.getByRole('heading', { name: 'Parole', exact: true })).toBeVisible();
}

/** Aggiunge una parola dall'elenco: foto, testo e i due audio. */
export async function aggiungiParola(page: Page, testo: string, foto: string): Promise<void> {
  await page.getByRole('button', { name: 'Nuova parola' }).click();
  await page.getByTestId('foto-galleria').setInputFiles(fixture(foto));
  await expect(page.getByLabel('Trascina la foto per centrarla').first()).toBeVisible();
  await page.getByLabel('Parola', { exact: true }).fill(testo);
  await registra(page, 'Ascolta: Parola intera');
  await registra(page, /^Ascolta: Sillaba iniziale/);
  await page.getByRole('button', { name: 'Salva parola' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: testo })).toBeVisible();
}

/**
 * A11Y-2: bersagli visibili di almeno 72 × 72 px e distanti almeno 24 px. La tastiera di
 * «Scrivi» ha 12 px tra i tasti (decisione H2): si controlla a parte con `spazio = 12`.
 */
export async function controllaBersagli(
  page: Page,
  dove: string,
  radice = 'body',
  spazio = 24,
  escludi = '',
): Promise<void> {
  const scatole = await page
    .locator(radice)
    .locator('button, a[href], input, select, textarea, [role="button"]')
    .evaluateAll(
      (elementi, escludi) =>
        elementi
          .filter((el) => (el as HTMLElement).offsetParent !== null)
          .filter((el) => !escludi || !el.closest(escludi))
          .map((el) => {
            const r = el.getBoundingClientRect();
            const nome = el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName;
            return { nome, x: r.x, y: r.y, w: r.width, h: r.height };
          }),
      escludi,
    );
  expect(scatole.length, dove).toBeGreaterThan(0);
  await controllaDentroLoSchermo(page, dove);
  for (const [i, a] of scatole.entries()) {
    expect.soft(Math.min(a.w, a.h), `${dove}: misura di «${a.nome}»`).toBeGreaterThanOrEqual(72);
    for (const b of scatole.slice(i + 1)) {
      const dx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), 0);
      const dy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h), 0);
      expect
        .soft(Math.max(dx, dy), `${dove}: spazio tra «${a.nome}» e «${b.nome}»`)
        .toBeGreaterThanOrEqual(spazio);
    }
  }
}

/** Nessun rosso nei colori calcolati della pagina (§8, A11Y-6): stessa regola di `eRosso`. */
export async function controllaNessunRosso(page: Page, dove: string): Promise<void> {
  const rossi = await page.evaluate(() => {
    const trovati: string[] = [];
    for (const el of document.querySelectorAll('body *')) {
      const stile = getComputedStyle(el);
      for (const proprieta of ['color', 'backgroundColor', 'borderTopColor', 'fill', 'stroke']) {
        const valore = stile.getPropertyValue(
          proprieta.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
        );
        const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(valore);
        if (!m || m[4] === '0') continue;
        const [r, g, b] = [m[1], m[2], m[3]].map((v) => Number(v) / 255) as [
          number,
          number,
          number,
        ];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const d = max - min;
        if (d === 0) continue;
        const l = (max + min) / 2;
        const s = d / (1 - Math.abs(2 * l - 1));
        let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h = (h * 60 + 360) % 360;
        if (s > 0.25 && (h >= 330 || h <= 20))
          trovati.push(`${el.tagName}.${el.className} ${proprieta}=${valore}`);
      }
    }
    return trovati;
  });
  expect(rossi, dove).toEqual([]);
}

/** Le schede che stanno nei menu a tendina della barra del caregiver (CARE-9). */
const MENU_DELLA_SCHEDA: Record<string, string> = {
  Frasi: 'Contenuti',
  Dialoghi: 'Contenuti',
  Sequenze: 'Contenuti',
  Agenda: 'Altro',
  Report: 'Altro',
  Impostazioni: 'Altro',
  Backup: 'Altro',
};

/**
 * Apre una scheda dell'area caregiver, passando dal suo menu a tendina se serve. Sullo
 * smartphone tutte le schede stanno nel solo menu «Menu» (A11Y-9, decisione L3).
 */
export async function apriScheda(page: Page, nome: string): Promise<void> {
  // Dalla larghezza, non da cosa è già visibile: la barra può non essere ancora comparsa.
  const telefono = (page.viewportSize()?.width ?? 1280) < 600;
  const menu = telefono ? null : MENU_DELLA_SCHEDA[nome];
  if (menu === null) await page.getByRole('button', { name: /^Menu/ }).click();
  else if (menu) await page.getByRole('button', { name: menu, exact: true }).click();
  await page.getByRole('button', { name: nome, exact: true }).click();
}

/**
 * A11Y-9: niente esce dai bordi dello schermo. La pagina non scorre di lato; i testi, le foto e
 * i pulsanti visibili stanno dentro la larghezza. Nelle schermate della paziente (fuori
 * dall'area caregiver) la pagina non scorre nemmeno in giù e i pulsanti stanno tutti nello
 * schermo, così non si nasconde niente sotto il bordo.
 */
export async function controllaDentroLoSchermo(page: Page, dove: string): Promise<void> {
  const fuori = await page.evaluate(() => {
    const larghezza = document.documentElement.clientWidth;
    const altezza = innerHeight;
    const paziente = !location.hash.startsWith('#/caregiver');
    const trovati: string[] = [];
    if (document.documentElement.scrollWidth > larghezza + 1) {
      trovati.push(`la pagina scorre di lato (${document.documentElement.scrollWidth} px)`);
    }
    if (paziente && document.documentElement.scrollHeight > altezza + 1) {
      trovati.push(`la pagina scorre in giù (${document.documentElement.scrollHeight} px)`);
    }
    const elementi = document.querySelectorAll(
      'button, a[href], input, select, textarea, img, video, p, h1, h2, h3, li, label',
    );
    for (const el of elementi) {
      if ((el as HTMLElement).offsetParent === null || el.closest('[aria-hidden="true"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const nome =
        el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 30) ?? el.tagName;
      if (r.left < -1 || r.right > larghezza + 1) {
        trovati.push(`«${nome}» esce di lato (${Math.round(r.left)}–${Math.round(r.right)})`);
      }
      const pulsante = el.matches('button, a[href], input, select, textarea');
      if (paziente && pulsante && (r.top < -1 || r.bottom > altezza + 1)) {
        trovati.push(`«${nome}» esce in basso (${Math.round(r.top)}–${Math.round(r.bottom)})`);
      }
    }
    return trovati;
  });
  expect.soft(fuori, `${dove}: dentro lo schermo`).toEqual([]);
}
