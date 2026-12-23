<!-- Gestione dei temi (CARE-3): aggiungi, rinomina, ordina, elimina se vuoto. -->
<script lang="ts">
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import { fmt, testi } from '../../i18n/it';
  import type { Theme } from '../../domain/types';
  import { getDb } from '../../data/db';
  import { tutteLeParole } from '../../data/repository/parole';
  import {
    aggiornaTema,
    aggiungiTema,
    elencoTemi,
    eliminaTema,
    spostaTema,
  } from '../../data/repository/temi';

  const t = testi.caregiver.temi;
  const db = getDb();

  let temi = $state<Theme[]>([]);
  let conteggi = $state<Record<string, number>>({});
  let nuovo = $state('');
  let inModifica = $state<string | undefined>(undefined);
  let nomeModificato = $state('');
  let avviso = $state<string | undefined>(undefined);

  async function carica(): Promise<void> {
    const [elenco, parole] = await Promise.all([elencoTemi(db), tutteLeParole(db)]);
    temi = elenco;
    conteggi = Object.fromEntries(
      elenco.map((tema) => [tema.id, parole.filter((p) => p.themeId === tema.id).length]),
    );
  }

  $effect(() => {
    void carica();
  });

  async function aggiungi(): Promise<void> {
    const nome = nuovo.trim();
    if (!nome) return;
    await aggiungiTema(db, nome);
    nuovo = '';
    await carica();
  }

  async function salvaNome(tema: Theme): Promise<void> {
    const nome = nomeModificato.trim();
    if (nome) await aggiornaTema(db, tema.id, { name: nome });
    inModifica = undefined;
    await carica();
  }

  async function elimina(tema: Theme): Promise<void> {
    avviso = (await eliminaTema(db, tema.id)) ? undefined : fmt(t.nonVuoto, { tema: tema.name });
    await carica();
  }

  async function sposta(tema: Theme, direzione: -1 | 1): Promise<void> {
    await spostaTema(db, tema.id, direzione);
    await carica();
  }
</script>

<section class="temi">
  <h1>{t.titolo}</h1>

  <form
    class="riga"
    onsubmit={(e) => {
      e.preventDefault();
      void aggiungi();
    }}
  >
    <input
      class="campo nuovo"
      bind:value={nuovo}
      placeholder={t.nomeNuovo}
      aria-label={t.nomeNuovo}
    />
    <button type="submit" class="pulsante primario" disabled={!nuovo.trim()}>{t.aggiungi}</button>
  </form>

  {#if avviso}<p class="avviso" role="alert">{avviso}</p>{/if}

  {#if temi.length === 0}
    <p class="nota">{t.nessuno}</p>
  {:else}
    <ul>
      {#each temi as tema, i (tema.id)}
        <li class="scheda riga">
          {#if inModifica === tema.id}
            <input class="campo nome" bind:value={nomeModificato} aria-label={t.rinomina} />
            <button type="button" class="pulsante primario" onclick={() => salvaNome(tema)}>
              {t.salva}
            </button>
            <button type="button" class="pulsante" onclick={() => (inModifica = undefined)}>
              {t.annulla}
            </button>
          {:else}
            <span class="nome">
              <strong>{tema.name}</strong>
              <span class="nota">{fmt(t.numeroParole, { n: conteggi[tema.id] ?? 0 })}</span>
            </span>
            <button
              type="button"
              class="pulsante tondo"
              aria-label={t.su}
              disabled={i === 0}
              onclick={() => sposta(tema, -1)}
            >
              <ArrowUp aria-hidden="true" />
            </button>
            <button
              type="button"
              class="pulsante tondo"
              aria-label={t.giu}
              disabled={i === temi.length - 1}
              onclick={() => sposta(tema, 1)}
            >
              <ArrowDown aria-hidden="true" />
            </button>
            <button
              type="button"
              class="pulsante"
              onclick={() => {
                inModifica = tema.id;
                nomeModificato = tema.name;
              }}
            >
              {t.rinomina}
            </button>
            <button type="button" class="pulsante" onclick={() => elimina(tema)}>
              {t.elimina}
            </button>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .temi {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .nuovo {
    flex: 1;
    max-width: 480px;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .nome {
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  input.nome {
    flex: 1;
  }
</style>
