<!-- Elenco delle parole (CARE-3, PATH-1): miniatura, tema, gradino, attiva o no. -->
<script lang="ts">
  import PackageOpen from '@lucide/svelte/icons/package-open';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { fmt, testi } from '../../i18n/it';
  import type { Theme, Word, WordProgress } from '../../domain/types';
  import { getDb } from '../../data/db';
  import {
    caricaDialoghiDemo,
    caricaFrasiDemo,
    caricaParoleDemo,
    caricaSequenzeDemo,
    ciSonoParoleDemo,
    togliParoleDemo,
  } from '../../data/repository/demo';
  import { impostaAttiva, tutteLeParole } from '../../data/repository/parole';
  import { elencoTemi } from '../../data/repository/temi';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { vai } from '../router.svelte';

  const t = testi.caregiver.parole;
  const db = getDb();

  let parole = $state<Word[]>([]);
  let temi = $state<Theme[]>([]);
  let progressi = $state<Record<string, WordProgress>>({});
  let filtro = $state('');
  let conDemo = $state(false);
  let occupato = $state(false);
  let messaggio = $state<{ testo: string; tipo: 'nota' | 'avviso' } | undefined>(undefined);

  const visibili = $derived(filtro ? parole.filter((p) => p.themeId === filtro) : parole);
  const nomeTema = $derived(Object.fromEntries(temi.map((tema) => [tema.id, tema.name])));

  async function carica(): Promise<void> {
    const [elenco, elencoTemiDb, prog] = await Promise.all([
      tutteLeParole(db),
      elencoTemi(db),
      db.wordProgress.toArray(),
    ]);
    parole = elenco;
    temi = elencoTemiDb;
    conDemo = await ciSonoParoleDemo(db);
    progressi = Object.fromEntries(prog.map((p) => [p.wordId, p]));
  }

  $effect(() => {
    void carica();
  });

  function etichettaGradino(id: string): string {
    const gradino = progressi[id]?.ladderStep ?? 1;
    return fmt(t.gradino, { n: gradino, nome: t.gradini[gradino] });
  }

  async function caricaDemo(): Promise<void> {
    occupato = true;
    messaggio = { testo: t.demo.caricando, tipo: 'nota' };
    try {
      const {
        audioFraseNelBrowser,
        fileDemoNelBrowser,
        fileDialogoNelBrowser,
        fileSequenzaNelBrowser,
      } = await import('../../demo/carica');
      const n = await caricaParoleDemo(db, testi.caregiver.temi.iniziali, fileDemoNelBrowser);
      await caricaSequenzeDemo(db, fileSequenzaNelBrowser);
      await caricaFrasiDemo(db, audioFraseNelBrowser);
      await caricaDialoghiDemo(db, fileDialogoNelBrowser);
      messaggio = { testo: fmt(t.demo.caricate, { n }), tipo: 'nota' };
    } catch {
      messaggio = { testo: t.demo.errore, tipo: 'avviso' };
    } finally {
      occupato = false;
      await carica();
    }
  }

  async function togliDemo(): Promise<void> {
    if (!confirm(t.demo.conferma)) return;
    const n = await togliParoleDemo(db);
    messaggio = { testo: fmt(t.demo.tolte, { n }), tipo: 'nota' };
    await carica();
  }

  async function cambiaStato(parola: Word): Promise<void> {
    await impostaAttiva(db, parola.id, !parola.active);
    await carica();
  }
</script>

<section class="parole">
  <div class="riga intestazione">
    <h1>{t.titolo}</h1>
    <label class="riga filtro">
      <span>{t.filtroTema}</span>
      <select class="campo" bind:value={filtro}>
        <option value="">{t.tuttiITemi}</option>
        {#each temi as tema (tema.id)}<option value={tema.id}>{tema.name}</option>{/each}
      </select>
    </label>
    <button type="button" class="pulsante primario" onclick={() => vai({ nome: 'nuova-parola' })}>
      <Plus aria-hidden="true" />
      {t.nuova}
    </button>
  </div>

  {#if visibili.length === 0}
    <p class="nota">{t.nessuna}</p>
  {:else}
    <ul class="griglia">
      {#each visibili as parola (parola.id)}
        <li class={['scheda carta', { spenta: !parola.active }]}>
          <button
            type="button"
            class="apri"
            onclick={() => vai({ nome: 'modifica-parola', id: parola.id })}
          >
            <ImmagineMedia sorgente={parola.imageId} alt="" classe="miniatura" />
            <strong class="testo">{parola.text}</strong>
            <span class="nota">{nomeTema[parola.themeId] ?? ''}</span>
            <span class="nota">{etichettaGradino(parola.id)}</span>
          </button>
          <button
            type="button"
            class="pulsante stato"
            aria-pressed={parola.active}
            aria-label={fmt(t.cambiaStato, { parola: parola.text })}
            onclick={() => cambiaStato(parola)}
          >
            {parola.active ? t.attiva : t.disattivata}
          </button>
        </li>
      {/each}
    </ul>
  {/if}

  <div class="scheda demo">
    <h2>{t.demo.titolo}</h2>
    <p class="nota">{t.demo.spiega}</p>
    {#if messaggio}<p class={messaggio.tipo} role="status">{messaggio.testo}</p>{/if}
    <div class="riga">
      <button type="button" class="pulsante" disabled={occupato} onclick={caricaDemo}>
        <PackageOpen aria-hidden="true" />
        {t.demo.carica}
      </button>
      {#if conDemo}
        <button type="button" class="pulsante" disabled={occupato} onclick={togliDemo}>
          <Trash2 aria-hidden="true" />
          {t.demo.togli}
        </button>
      {/if}
    </div>
    <p class="nota crediti">{t.demo.crediti}</p>
  </div>
</section>

<style>
  .parole {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .intestazione h1 {
    flex: 1;
  }

  .filtro select {
    width: auto;
    min-width: 220px;
  }

  .griglia {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 20px;
  }

  .carta {
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .carta.spenta {
    opacity: 0.6;
  }

  .apri {
    display: flex;
    flex-direction: column;
    gap: 4px;
    text-align: left;
    font: inherit;
    background: none;
    border: none;
    padding: 0;
    color: inherit;
    cursor: pointer;
  }

  .apri :global(.miniatura) {
    border-radius: 12px;
    margin-bottom: 6px;
  }

  .testo {
    font-size: 24px;
  }

  .nota {
    font-size: 16px;
  }

  .demo {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 24px;
  }

  .demo h2 {
    margin: 0;
  }

  .crediti {
    font-size: 14px;
  }

  .stato[aria-pressed='true'] {
    border-color: var(--colore-primario);
    color: var(--colore-primario-inchiostro);
  }

  /* Smartphone (A11Y-9, decisione L3): due parole per riga. */
  @media (max-width: 599px) {
    .griglia {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .carta {
      padding: 8px;
      min-width: 0;
    }

    .testo {
      font-size: 20px;
      overflow-wrap: anywhere;
    }

    .filtro select {
      min-width: 0;
      width: 100%;
    }
  }
</style>
