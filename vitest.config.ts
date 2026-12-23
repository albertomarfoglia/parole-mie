import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';

// I calcoli sui giorni usano l'ora locale: fuso fisso, così i test danno lo stesso
// risultato sul PC e nella CI. Impostato qui, lo ereditano anche i processi dei test.
process.env['TZ'] = 'Europe/Rome';

export default defineConfig({
  plugins: [svelte(), svelteTesting()],
  test: {
    include: ['src/**/*.test.ts', 'tests/unit/**/*.test.ts'],
    // La logica di dominio gira in Node; i test dei componenti scelgono jsdom con
    // il commento `// @vitest-environment jsdom` in cima al file.
    environment: 'node',
    setupFiles: ['./vitest.setup.ts'],
    restoreMocks: true,
    env: { TZ: 'Europe/Rome' },
  },
});
