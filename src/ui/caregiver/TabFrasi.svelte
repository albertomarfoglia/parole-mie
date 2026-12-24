<!-- Scheda Frasi (EX-FRA, CARE-8): le frasi di «Chi fa cosa», con le foto di chi, azione e cosa. -->
<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import { getDb } from '../../data/db';
  import { elencoFrasi } from '../../data/repository/frasi';
  import { tutteLeParole } from '../../data/repository/parole';
  import type { Sentence, Word } from '../../domain/types';
  import { testi } from '../../i18n/it';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { vai } from '../router.svelte';

  const t = testi.caregiver.frasi;
  const db = getDb();
  let frasi = $state<Sentence[]>([]);
  let parole = $state.raw(new Map<string, Word>());

  $effect(() => {
    void (async () => {
      parole = new Map((await tutteLeParole(db)).map((w) => [w.id, w]));
      frasi = await elencoFrasi(db);
    })();
  });

  const fotoDi = (id: string): string | undefined => parole.get(id)?.imageId;
</script>

<section class="frasi">
  <div class="riga intestazione">
    <h1>{t.titolo}</h1>
    <button type="button" class="pulsante primario" onclick={() => vai({ nome: 'nuova-frase' })}>
      <Plus aria-hidden="true" />
      {t.nuova}
    </button>
  </div>
  <p class="nota">{t.spiega}</p>

  {#if frasi.length === 0}
    <p class="nota">{t.nessuna}</p>
  {:else}
    <ul class="griglia">
      {#each frasi as f (f.id)}
        <li class="scheda carta">
          <button
            type="button"
            class="apri"
            onclick={() => vai({ nome: 'modifica-frase', id: f.id })}
          >
            <span class="anteprime">
              {#each [f.agentId, f.verbId, f.objectId] as id, i (i)}
                <ImmagineMedia sorgente={fotoDi(id)} alt="" classe="miniatura" />
              {/each}
            </span>
            <strong class="testo">{f.text}</strong>
            {#if !f.agentFoilIds?.length || !f.objectFoilIds?.length}
              <span class="avviso-breve" data-testid="senza-sbagliate">{t.senzaSbagliate}</span>
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .frasi {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .intestazione h1 {
    flex: 1;
  }

  .avviso-breve {
    font-size: 18px;
    font-weight: 700;
    color: var(--colore-aiuto-inchiostro);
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
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    margin-bottom: 6px;
  }

  .anteprime :global(.miniatura) {
    width: 100%;
    border-radius: 8px;
  }

  .testo {
    font-size: 22px;
  }
</style>
