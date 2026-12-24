import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** GitHub Pages pubblica il repository sotto /parole-mie/. */
const BASE = '/parole-mie/';

export default defineConfig({
  base: BASE,
  plugins: [
    svelte(),
    VitePWA({
      // D4: niente aggiornamenti automatici con ricarica; la nuova versione parte alla prossima apertura.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Parole Mie',
        short_name: 'Parole Mie',
        description: 'Allenare a casa il linguaggio dopo un ictus.',
        lang: 'it',
        dir: 'ltr',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        // A11Y-7: orizzontale prioritario, verticale supportato.
        orientation: 'any',
        theme_color: '#0F7C6E',
        background_color: '#F3F5F7',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // PERF-1: tutto ciò che serve all'app finisce nella cache all'installazione.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,woff2,opus,webm,json,webmanifest}'],
        // PERF-4: il modello ASR non si scarica con l'app, solo se l'ASR viene attivato.
        globIgnores: ['**/models/**'],
        // Decisione J2: vosk-browser (circa 6 MB, motore WebAssembly incluso) entra nella
        // precache, così il riconoscimento funziona offline anche dopo un aggiornamento.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: `${BASE}index.html`,
        cleanupOutdatedCaches: true,
        // PRIV-1: nessuna regola di cache verso altri domini.
        runtimeCaching: [],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    target: 'es2022',
    // vosk-browser ha il motore WebAssembly dentro (circa 6 MB): si carica solo con l'ASR (J2).
    chunkSizeWarningLimit: 6000,
  },
});
