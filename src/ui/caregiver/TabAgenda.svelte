<!-- Scheda Agenda (COG-4, CARE-8, decisione I8): gli impegni con ora, foto e giorni. -->
<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import { getDb } from '../../data/db';
  import { elencoImpegni } from '../../data/repository/agenda';
  import type { AgendaItem } from '../../domain/types';
  import { testi } from '../../i18n/it';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { vai } from '../router.svelte';

  const t = testi.caregiver.agenda;
  const db = getDb();
  let impegni = $state<AgendaItem[]>([]);

  $effect(() => {
    void (async () => {
      impegni = await elencoImpegni(db);
    })();
  });

  function quando(i: AgendaItem): string {
    if (i.date) return new Date(`${i.date}T00:00`).toLocaleDateString('it', { dateStyle: 'long' });
    return (i.weekdays ?? []).map((g) => t.giorni[g - 1]).join(' · ');
  }
</script>

<section class="agenda">
  <div class="riga intestazione">
    <h1>{t.titolo}</h1>
    <button type="button" class="pulsante primario" onclick={() => vai({ nome: 'nuovo-impegno' })}>
      <Plus aria-hidden="true" />
      {t.nuovo}
    </button>
  </div>
  <p class="nota">{t.spiega}</p>

  {#if impegni.length === 0}
    <p class="nota">{t.nessuno}</p>
  {:else}
    <ul class="griglia">
      {#each impegni as i (i.id)}
        <li class="scheda carta">
          <button
            type="button"
            class="apri"
            onclick={() => vai({ nome: 'modifica-impegno', id: i.id })}
          >
            {#if i.imageId}<ImmagineMedia sorgente={i.imageId} alt="" classe="miniatura" />{/if}
            <span class="testi">
              <strong class="ora">{i.time}</strong>
              <span class="testo">{i.label}</span>
              <span class="nota">{quando(i)}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .agenda {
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
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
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
    width: 88px;
    flex: none;
    border-radius: 8px;
  }

  .testi {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .ora {
    font-size: 26px;
  }

  .testo {
    font-size: 22px;
  }
</style>
