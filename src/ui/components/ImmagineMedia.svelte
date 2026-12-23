<!-- Immagine salvata come Blob nella base dati (§11). L'URL locale si libera da solo. -->
<script lang="ts">
  import { getDb } from '../../data/db';
  import { leggiMedia } from '../../data/repository/media';

  interface Props {
    /** Id del media, oppure direttamente un Blob non ancora salvato. */
    sorgente: string | Blob | undefined;
    alt: string;
    classe?: string;
  }

  let { sorgente, alt, classe = '' }: Props = $props();
  let url = $state<string | undefined>(undefined);

  $effect(() => {
    let annullato = false;
    let creato: string | undefined;
    const s = sorgente;
    void (async () => {
      const blob = typeof s === 'string' ? (await leggiMedia(getDb(), s))?.blob : s;
      if (annullato || !blob) return;
      creato = URL.createObjectURL(blob);
      url = creato;
    })();
    return () => {
      annullato = true;
      if (creato) URL.revokeObjectURL(creato);
      url = undefined;
    };
  });
</script>

{#if url}
  <img src={url} {alt} class={classe} draggable="false" />
{:else}
  <span class="vuota {classe}" role="img" aria-label={alt}></span>
{/if}

<style>
  img,
  .vuota {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    /* Sempre intera, mai tagliata né deformata, anche se il riquadro non è quadrato. */
    object-fit: contain;
  }

  .vuota {
    background: var(--colore-traccia);
  }
</style>
