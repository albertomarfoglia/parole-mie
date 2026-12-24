<!-- Scheda Dialoghi (EX-DIA, SCR-1, CARE-8): i dialoghi personali, con la foto e le battute. -->
<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import { getDb } from '../../data/db';
  import { elencoDialoghi } from '../../data/repository/dialoghi';
  import type { Dialogue } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { vai } from '../router.svelte';

  const t = testi.caregiver.dialoghi;
  const db = getDb();
  let dialoghi = $state<Dialogue[]>([]);

  $effect(() => {
    void (async () => {
      dialoghi = await elencoDialoghi(db);
    })();
  });
</script>

<section class="dialoghi">
  <div class="riga intestazione">
    <h1>{t.titolo}</h1>
    <button type="button" class="pulsante primario" onclick={() => vai({ nome: 'nuovo-dialogo' })}>
      <Plus aria-hidden="true" />
      {t.nuovo}
    </button>
  </div>
  <p class="nota">{t.spiega}</p>

  {#if dialoghi.length === 0}
    <p class="nota">{t.nessuno}</p>
  {:else}
    <ul class="griglia">
      {#each dialoghi as d (d.id)}
        <li class="scheda carta">
          <button
            type="button"
            class="apri"
            onclick={() => vai({ nome: 'modifica-dialogo', id: d.id })}
          >
            {#if d.imageId}<ImmagineMedia sorgente={d.imageId} alt="" classe="miniatura" />{/if}
            <span class="testi">
              <strong class="testo">{d.title}</strong>
              <span class="nota">{fmt(t.battute, { n: d.lines.length })}</span>
              {#each d.lines as b, i (i)}
                <span class={['battuta', b.who]}>{b.text}</span>
              {/each}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .dialoghi {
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
    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
    gap: 20px;
  }

  .carta {
    padding: 12px;
  }

  .apri {
    width: 100%;
    display: flex;
    gap: 12px;
    text-align: left;
    font: inherit;
    background: none;
    border: none;
    padding: 0;
    color: inherit;
    cursor: pointer;
  }

  .apri :global(.miniatura) {
    width: 96px;
    flex: none;
    border-radius: 8px;
  }

  .testi {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .testo {
    font-size: 22px;
  }

  .battuta {
    font-size: 16px;
    padding: 2px 8px;
    border-radius: 8px;
    background: var(--colore-sfondo);
    align-self: flex-start;
  }

  .battuta.lei {
    align-self: flex-end;
    background: var(--colore-primario-tinta);
  }
</style>
