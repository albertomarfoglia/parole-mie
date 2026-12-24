<!--
  Sorprese del caregiver (FB-7, decisione H7): foto di famiglia, canzoni o messaggi registrati.
  Ne arriva una alla fine della sessione con cui la paziente raggiunge per la prima volta i 4
  giorni della settimana, nell'ordine di questo elenco.
-->
<script lang="ts">
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import ImageIcon from '@lucide/svelte/icons/image';
  import Music from '@lucide/svelte/icons/music';
  import Play from '@lucide/svelte/icons/play';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { getDb, nuovoId } from '../../data/db';
  import { eliminaMediaNonUsati, salvaMedia } from '../../data/repository/media';
  import { riproduciMedia } from '../../audio/voci';
  import { sposta } from '../../domain/sequenze';
  import type { Surprise } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { apriImmagine, esportaRidotta } from './foto/immagine';
  import RegistraAudio from './RegistraAudio.svelte';

  interface Props {
    sorprese: readonly Surprise[];
    /** Salva il nuovo elenco (sempre un array nuovo, mai un proxy). */
    oncambia: (sorprese: Surprise[]) => Promise<void>;
  }

  let { sorprese, oncambia }: Props = $props();
  const t = testi.caregiver.impostazioni;
  const db = getDb();
  const data = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' });

  let inputFoto = $state<HTMLInputElement | undefined>(undefined);
  let inputAudio = $state<HTMLInputElement | undefined>(undefined);
  let nuovoMessaggio = $state(0);
  let errore = $state(false);

  async function aggiungi(kind: Surprise['kind'], blob: Blob): Promise<void> {
    const m = await salvaMedia(db, kind, blob);
    await oncambia([...sorprese, { id: nuovoId(), mediaId: m.id, kind }]);
  }

  async function sceltaFoto(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    errore = false;
    try {
      const immagine = await apriImmagine(file);
      const blob = await esportaRidotta(immagine);
      immagine.close();
      await aggiungi('image', blob);
    } catch {
      errore = true;
    }
  }

  async function sceltaAudio(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    errore = !file.type.startsWith('audio/');
    if (!errore) await aggiungi('audio', file);
  }

  async function messaggio(blob: Blob): Promise<void> {
    await aggiungi('audio', blob);
    nuovoMessaggio++;
  }

  async function elimina(s: Surprise): Promise<void> {
    await oncambia(sorprese.filter((x) => x.id !== s.id));
    await eliminaMediaNonUsati(db, [s.mediaId]);
  }
</script>

<fieldset class="scheda" data-testid="sorprese">
  <legend>{t.sorprese}</legend>
  <p class="nota">{t.sorpreseNota}</p>
  {#if sorprese.length === 0}
    <p class="nota">{t.sorpreseNessuna}</p>
  {:else}
    <ol class="elenco">
      {#each sorprese as s, i (s.id)}
        <li class="riga" data-arrivata={s.shownAt !== undefined}>
          <span class="numero">{i + 1}</span>
          {#if s.kind === 'image'}
            <ImmagineMedia sorgente={s.mediaId} alt={t.sorpresaFoto} classe="miniatura" />
          {:else}
            <button
              type="button"
              class="pulsante tondo primario"
              aria-label={`${testi.caregiver.audio.ascolta} ${i + 1}`}
              onclick={() => void riproduciMedia(s.mediaId)}
            >
              <Play size={22} aria-hidden="true" />
            </button>
          {/if}
          <span class="stato">
            {s.shownAt === undefined
              ? t.sorpresaInAttesa
              : fmt(t.sorpresaArrivata, { data: data.format(s.shownAt) })}
          </span>
          <button
            type="button"
            class="pulsante tondo"
            aria-label={fmt(t.spostaSu, { n: i + 1 })}
            disabled={i === 0}
            onclick={() => void oncambia(sposta(sorprese, i, -1))}
          >
            <ArrowUp size={22} aria-hidden="true" />
          </button>
          <button
            type="button"
            class="pulsante tondo"
            aria-label={fmt(t.spostaGiu, { n: i + 1 })}
            disabled={i === sorprese.length - 1}
            onclick={() => void oncambia(sposta(sorprese, i, 1))}
          >
            <ArrowDown size={22} aria-hidden="true" />
          </button>
          <button type="button" class="pulsante" onclick={() => void elimina(s)}>
            <Trash2 size={22} aria-hidden="true" />
            {t.elimina}
          </button>
        </li>
      {/each}
    </ol>
  {/if}
  {#if errore}<p class="avviso" role="alert">{t.sorpresaErrore}</p>{/if}
  <div class="riga">
    <button type="button" class="pulsante" onclick={() => inputFoto?.click()}>
      <ImageIcon size={22} aria-hidden="true" />
      {t.aggiungiFoto}
    </button>
    <input
      bind:this={inputFoto}
      type="file"
      accept="image/*"
      hidden
      data-testid="sorpresa-foto"
      onchange={sceltaFoto}
    />
    <button type="button" class="pulsante" onclick={() => inputAudio?.click()}>
      <Music size={22} aria-hidden="true" />
      {t.aggiungiAudio}
    </button>
    <input
      bind:this={inputAudio}
      type="file"
      accept="audio/*"
      hidden
      data-testid="sorpresa-audio"
      onchange={sceltaAudio}
    />
  </div>
  {#key nuovoMessaggio}
    <RegistraAudio etichetta={t.registraSorpresa} audio={undefined} oncambia={messaggio} />
  {/key}
</fieldset>

<style>
  fieldset {
    border: none;
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin: 0;
  }

  legend {
    font-size: 24px;
    font-weight: 700;
    padding: 0;
    margin-bottom: 8px;
    float: left;
    width: 100%;
  }

  p {
    margin: 0;
  }

  .elenco {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .numero {
    font-weight: 700;
    min-width: 24px;
  }

  .elenco :global(.miniatura) {
    width: 72px;
    height: 72px;
    object-fit: cover;
    border-radius: 12px;
  }

  .stato {
    flex: 1;
    min-width: 160px;
  }

  [data-arrivata='true'] .stato {
    color: var(--colore-testo-secondario);
  }
</style>
