<!-- Riga «registra / ascolta / registra di nuovo» del mockup 05 (CARE-2, CARE-5). -->
<script lang="ts">
  import Mic from '@lucide/svelte/icons/mic';
  import Play from '@lucide/svelte/icons/play';
  import Square from '@lucide/svelte/icons/square';
  import { fmt, testi } from '../../i18n/it';
  import { barre } from '../../audio/forma';
  import {
    avviaRegistrazione,
    decodifica,
    type RegistrazioneInCorso,
  } from '../../audio/registratore';
  import { riproduci } from '../../audio/riproduttore';

  interface Props {
    etichetta: string;
    audio: Blob | undefined;
    oncambia: (audio: Blob) => void;
  }

  let { etichetta, audio, oncambia }: Props = $props();
  const t = testi.caregiver.audio;
  const BARRE = 12;

  let inCorso = $state<RegistrazioneInCorso | undefined>(undefined);
  let livelli = $state<number[]>([]);
  let forma = $state<number[]>([]);
  let durata = $state<number | undefined>(undefined);
  let errore = $state(false);

  $effect(() => {
    const a = audio;
    forma = [];
    durata = undefined;
    if (!a) return;
    let annullato = false;
    decodifica(a)
      .then((d) => {
        if (annullato) return;
        forma = barre(d.campioni, BARRE);
        durata = d.durata;
      })
      .catch(() => {});
    return () => {
      annullato = true;
    };
  });

  // Se il componente sparisce durante una registrazione, il microfono si spegne.
  $effect(() => () => inCorso?.annulla());

  async function registra(): Promise<void> {
    errore = false;
    livelli = [];
    try {
      const r = await avviaRegistrazione({
        onLivello: (v) => {
          livelli = [...livelli.slice(-(BARRE - 1)), v];
        },
      });
      inCorso = r;
      const { blob } = await r.fine;
      inCorso = undefined;
      oncambia(blob);
    } catch (e) {
      inCorso = undefined;
      if (!(e instanceof DOMException && e.name === 'AbortError')) errore = true;
    }
  }
</script>

<div class="riga-audio">
  <span class="nome">{etichetta}</span>
  {#if inCorso}
    <button type="button" class="pulsante scuro" onclick={() => inCorso?.ferma()}>
      <Square size={20} aria-hidden="true" />
      {t.ferma}
    </button>
    <span class="barre vive" aria-label={t.inRegistrazione} role="status">
      {#each Array.from({ length: BARRE }, (_, i) => livelli[i] ?? 0) as v, i (i)}
        <span style:height="{Math.max(8, v * 40)}px"></span>
      {/each}
    </span>
  {:else if audio}
    <button
      type="button"
      class="pulsante tondo primario"
      aria-label={`${t.ascolta}: ${etichetta}`}
      onclick={() => audio && riproduci(audio)}
    >
      <Play size={22} aria-hidden="true" />
    </button>
    <span class="barre" aria-hidden="true">
      {#each forma as v, i (i)}<span style:height="{Math.max(6, v * 40)}px"></span>{/each}
    </span>
    {#if durata !== undefined}<span class="nota">
        {fmt(t.durata, { secondi: durata.toFixed(1) })}
      </span>{/if}
    <button type="button" class="pulsante" onclick={registra}>{t.registraDiNuovo}</button>
  {:else}
    <button type="button" class="pulsante scuro" onclick={registra}>
      <Mic size={20} aria-hidden="true" />
      {t.registra}
    </button>
    <span class="nota">{t.nonRegistrato}</span>
  {/if}
  {#if errore}<p class="avviso" role="alert">{t.microfonoNegato}</p>{/if}
</div>

<style>
  .riga-audio {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    padding: 14px 18px;
    border-radius: 14px;
    background: var(--colore-sfondo);
  }

  .nome {
    min-width: 200px;
  }

  .barre {
    flex: 1;
    min-width: 120px;
    height: 44px;
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .barre span {
    width: 5px;
    border-radius: 3px;
    background: var(--colore-primario);
  }

  .barre.vive span {
    background: var(--colore-ascolto-forte);
    transition: height 80ms linear;
  }

  .avviso {
    width: 100%;
    margin: 0;
  }
</style>
