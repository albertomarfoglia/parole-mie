<!-- Scheda Sequenze (COG-3): le attività di «Metti in ordine», con il primo passo come anteprima. -->
<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import { getDb } from '../../data/db';
  import { leggiImpostazioni } from '../../data/repository/impostazioni';
  import { elencoSequenze } from '../../data/repository/sequenze';
  import type { Sequence } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { vai } from '../router.svelte';

  const t = testi.caregiver.sequenze;
  const db = getDb();
  let sequenze = $state<Sequence[]>([]);
  let approvati = $state(true);

  $effect(() => {
    void (async () => {
      sequenze = await elencoSequenze(db);
      approvati = (await leggiImpostazioni(db)).cogApproved;
    })();
  });
</script>

<section class="sequenze">
  <div class="riga intestazione">
    <h1>{t.titolo}</h1>
    <button type="button" class="pulsante primario" onclick={() => vai({ nome: 'nuova-sequenza' })}>
      <Plus aria-hidden="true" />
      {t.nuova}
    </button>
  </div>
  <p class="nota">{t.spiega}</p>
  {#if !approvati}<p class="nota">{t.nonApprovati}</p>{/if}

  {#if sequenze.length === 0}
    <p class="nota">{t.nessuna}</p>
  {:else}
    <ul class="griglia">
      {#each sequenze as s (s.id)}
        <li class="scheda carta">
          <button
            type="button"
            class="apri"
            onclick={() => vai({ nome: 'modifica-sequenza', id: s.id })}
          >
            <span class="anteprime">
              {#each s.steps as p, i (i)}
                <ImmagineMedia sorgente={p.imageId} alt="" classe="miniatura" />
              {/each}
            </span>
            <strong class="testo">{s.title}</strong>
            <span class="nota">{fmt(t.passi, { n: s.steps.length })}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .sequenze {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .intestazione h1 {
    flex: 1;
  }

  .griglia {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 20px;
  }

  .carta {
    padding: 12px;
  }

  .apri {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 6px;
    text-align: left;
    font: inherit;
    background: none;
    border: none;
    padding: 0;
    color: inherit;
    cursor: pointer;
  }

  .anteprime {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
    margin-bottom: 6px;
  }

  .anteprime :global(.miniatura) {
    width: 100%;
    border-radius: 8px;
  }

  .testo {
    font-size: 24px;
  }

  .nota {
    font-size: 16px;
    margin: 0;
  }
</style>
