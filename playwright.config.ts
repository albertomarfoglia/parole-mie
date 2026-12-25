import { defineConfig, devices } from '@playwright/test';

const PORTA = 4173;
const BASE_URL = `http://localhost:${PORTA}/parole-mie/`;

/**
 * I test girano sulla build di produzione: il service worker esiste solo lì (PERF-1).
 * Dimensioni dei mockup: 1280 × 800 orizzontale, più il verticale (A11Y-7). Lo smartphone
 * (A11Y-9) è 360 × 740, cioè un telefono stretto con l'app installata e la barra di stato: ci
 * girano i test delle schermate, non quelli lunghi del pacchetto di prova e del riconoscimento.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    locale: 'it-IT',
    hasTouch: true,
    serviceWorkers: 'allow',
    trace: 'retain-on-failure',
    // Microfono finto di Chromium per registrare gli audio del caregiver (CARE-2).
    permissions: ['microphone'],
    launchOptions: {
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    },
  },
  projects: [
    {
      name: 'tablet-orizzontale',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, hasTouch: true },
    },
    {
      name: 'tablet-verticale',
      use: { ...devices['Desktop Chrome'], viewport: { width: 800, height: 1280 }, hasTouch: true },
    },
    {
      name: 'telefono',
      testIgnore: [/demo\.spec/, /riconoscimento\.spec/, /guida-foto\.spec/],
      use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 740 }, hasTouch: true },
    },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORTA} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
