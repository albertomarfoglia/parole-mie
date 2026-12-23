import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';
import svelteConfig from './svelte.config.js';

/**
 * PRIV-1: nessuna richiesta di rete a runtime e nessuna Web Speech API.
 * Un'eccezione motivata (es. leggere un file di public/demo/) va segnata con
 * `// eslint-disable-next-line no-restricted-globals -- motivo`.
 */
const reteVietata = 'PRIV-1: niente richieste di rete a runtime (vedi CLAUDE.md).';
const vocaleVietata =
  'Web Speech API vietata (CLAUDE.md): usare audio registrati o generati in sviluppo.';

export default ts.config(
  {
    ignores: [
      'dist/',
      'dev-dist/',
      'coverage/',
      'playwright-report/',
      'test-results/',
      'node_modules/',
    ],
  },
  js.configs.recommended,
  ...ts.configs.strict,
  ...svelte.configs.recommended,
  prettier,
  ...svelte.configs.prettier,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        extraFileExtensions: ['.svelte'],
        parser: ts.parser,
        svelteConfig,
      },
    },
  },
  {
    files: ['src/**/*.ts', 'src/**/*.svelte'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: reteVietata },
        { name: 'XMLHttpRequest', message: reteVietata },
        { name: 'WebSocket', message: reteVietata },
        { name: 'EventSource', message: reteVietata },
        { name: 'speechSynthesis', message: vocaleVietata },
        { name: 'SpeechSynthesisUtterance', message: vocaleVietata },
        { name: 'SpeechRecognition', message: vocaleVietata },
        { name: 'webkitSpeechRecognition', message: vocaleVietata },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'navigator', property: 'sendBeacon', message: reteVietata },
        { object: 'window', property: 'fetch', message: reteVietata },
        { object: 'globalThis', property: 'fetch', message: reteVietata },
        { object: 'window', property: 'speechSynthesis', message: vocaleVietata },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^(https?:)?\\/\\//]',
          message: 'PRIV-1: niente URL remoti nel codice dell’app.',
        },
      ],
    },
  },
);
