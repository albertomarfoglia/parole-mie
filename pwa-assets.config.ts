import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Genera una volta le icone PNG in public/ a partire da public/favicon.svg (`npm run icons`).
// Le PNG sono nel repository, così la build e la CI non hanno bisogno del generatore.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#0F7C6E' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#0F7C6E' } },
  },
  images: ['public/favicon.svg'],
});
