import { mount } from 'svelte';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource/atkinson-hyperlegible/latin-400.css';
import '@fontsource/atkinson-hyperlegible/latin-700.css';
import './ui/global.css';
import App from './App.svelte';
import { getDb, richiediArchiviazionePersistente } from './data/db';
import { applyTheme } from './ui/theme';

applyTheme();

const bersaglio = document.getElementById('app');
if (!bersaglio) throw new Error('Elemento #app mancante in index.html');

const app = mount(App, { target: bersaglio });

// PRIV-2: dati sul dispositivo, al riparo dalle pulizie automatiche del browser.
void richiediArchiviazionePersistente();
void getDb()
  .open()
  .catch((errore: unknown) => {
    console.error('Base dati non disponibile', errore);
  });

// PERF-1: service worker con precache completa. Decisione D4: la nuova versione resta in attesa
// e si attiva alla prossima apertura dell'app, senza messaggi né ricariche durante l'uso.
registerSW({ immediate: true });

export default app;
