<!--
  «Ascolta e scegli» (EX-ASC, mockup 06): l'app pronuncia la parola con la voce del caregiver,
  la paziente tocca la foto. Con la foto giusta: festa (FB-3). Con un'altra foto non succede
  niente di negativo: si illumina quella giusta e si risente la parola (FB-1, decisione E5).

  Con `modo="leggi"` è «Leggi e abbina» (EX-LEG): al posto dell'audio c'è la parola scritta
  grande, che non si sente finché non sceglie. Dopo la scelta si sente la parola e c'è l'invito
  a leggerla ad alta voce, senza autovalutazione: l'esito è la scelta (decisione H10).
  La parola sta sullo sfondo, senza riquadro, perché non sembri una carta da toccare; una freccia
  indica le foto e, se la paziente tocca la parola, le foto si illuminano di arancio (EX-LEG).
-->
<script lang="ts">
  import SegnoAzione from '../../ui/components/SegnoAzione.svelte';
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Check from '@lucide/svelte/icons/check';
  import Speech from '@lucide/svelte/icons/speech';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import { onMount } from 'svelte';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { riproduciMedia } from '../../audio/voci';
  import type { Word } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';

  interface Props {
    target: Word;
    /** Foto da mostrare, target compreso, già in ordine casuale. */
    scelte: Word[];
    contesto: ContestoFesta;
    onesito: (giusta: boolean) => void;
    onavanti: () => void;
    /** «ascolta» = EX-ASC, «leggi» = EX-LEG. */
    modo?: 'ascolta' | 'leggi';
  }

  let { target, scelte, contesto, onesito, onavanti, modo = 'ascolta' }: Props = $props();
  const leggi = $derived(modo === 'leggi');
  /** Le parole lunghe («spazzolino») devono stare su una riga: mai meno di 48 px (A11Y-3). */
  const misuraScritta = $derived(target.text.length <= 6 ? 72 : target.text.length <= 8 ? 60 : 48);
  const t = testi.esercizi;
  let scelta = $state<string | undefined>(undefined);
  const giusta = $derived(scelta === target.id);
  let chiuso = false;
  /** Le foto si illuminano quando la paziente tocca la parola scritta invece di una foto. */
  let richiamo = $state(false);
  let timerRichiamo: ReturnType<typeof setTimeout> | undefined;

  function richiamaLeFoto(): void {
    if (scelta) return;
    richiamo = true;
    clearTimeout(timerRichiamo);
    timerRichiamo = setTimeout(() => (richiamo = false), 1600);
  }

  function ascolta(): void {
    void riproduciMedia(target.audioWordId);
  }

  function tocca(id: string): void {
    if (scelta) return;
    scelta = id;
    richiamo = false;
    const ok = id === target.id;
    onesito(ok);
    avviaFesta(ok ? 'medio' : 'piccolo', contesto);
    void (async () => {
      // Se la paziente tocca «Ascolta» mentre la parola suona, la sequenza si ferma.
      const finita = await riproduciMedia(target.audioWordId);
      if (ok && finita && !chiuso) await diciComplimento(contesto);
    })();
  }

  function avanti(): void {
    chiuso = true;
    fermaRiproduzione();
    onavanti();
  }

  onMount(() => {
    // In «Leggi e abbina» la parola si sente solo dopo la scelta: prima va letta.
    if (modo === 'ascolta') ascolta();
    return () => {
      chiuso = true;
      clearTimeout(timerRichiamo);
    };
  });
</script>

<div class="ascolta-e-scegli">
  <div class="lato">
    {#if leggi}
      <!-- La parola non è un pulsante: toccarla fa solo illuminare le foto. -->
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="scritta" data-testid="parola-scritta" onclick={richiamaLeFoto}>
        <p class="parola" lang="it" style:font-size="{misuraScritta}px">{target.text}</p>
        {#if scelta}
          <p class="invito"><Speech size={40} aria-hidden="true" />{t.leggila}</p>
        {:else}
          <span class="freccia orizzontale" aria-hidden="true">
            <ArrowRight size={96} strokeWidth={2.5} />
          </span>
          <span class="freccia verticale" aria-hidden="true">
            <ArrowDown size={72} strokeWidth={2.5} />
          </span>
        {/if}
      </div>
    {/if}
    {#if !leggi || scelta}
      <button type="button" class={['ascolto', { piccolo: leggi }]} onclick={ascolta}>
        <span class="cerchio" aria-hidden="true"><Volume2 size={84} strokeWidth={2.5} /></span>
        <span class="etichetta">{t.ascolta}</span>
      </button>
    {/if}
    {#if scelta}
      <div class="avanti">
        <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
      </div>
    {/if}
  </div>

  <div class={['griglia', `n${scelte.length}`, { richiamo }]}>
    {#each scelte as s, i (s.id)}
      {@render carta(s, i)}
    {/each}
  </div>
</div>

{#snippet carta(s: Word, i: number)}
  <button
    type="button"
    class={[
      'carta',
      { giusta: scelta && s.id === target.id, spenta: scelta && s.id !== target.id },
    ]}
    data-parola={s.id}
    aria-label={fmt(t.foto, { n: i + 1 })}
    disabled={scelta !== undefined && s.id !== target.id}
    onclick={() => (scelta ? ascolta() : tocca(s.id))}
  >
    <ImmagineMedia sorgente={s.imageId} alt="" />
    {#if s.kind === 'verb'}<SegnoAzione />{/if}
    {#if scelta && s.id === target.id}
      <span class="spunta" aria-hidden="true"><Check size={40} strokeWidth={3.5} /></span>
      {#if !leggi || giusta}
        <span class="nome" lang="it">{giusta ? `${t.si} ${s.text}` : s.text}</span>
      {/if}
    {/if}
  </button>
{/snippet}

<style>
  .ascolta-e-scegli {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(240px, 0.4fr) 1fr;
    gap: 32px;
    min-height: 0;
  }

  .lato {
    display: flex;
    flex-direction: column;
    gap: var(--misura-spazio-min);
  }

  .ascolto {
    flex: 1;
    min-height: 200px;
    border: none;
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 20px;
    cursor: pointer;
    color: var(--colore-testo);
  }

  .cerchio {
    width: 168px;
    height: 168px;
    border-radius: 50%;
    background: var(--colore-ascolto-forte);
    color: var(--colore-su-colore);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .etichetta {
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
  }

  /* Sullo sfondo, senza riquadro né bordo: le uniche carte sono le foto. */
  .scritta {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 16px;
    text-align: center;
  }

  .parola {
    margin: 0;
    font-weight: 700;
    line-height: 1.1;
  }

  .freccia {
    display: inline-flex;
    color: var(--colore-testo-secondario);
  }

  .freccia.verticale {
    display: none;
  }

  .richiamo .carta:not(:disabled) {
    border-color: var(--colore-aiuto);
    box-shadow: 0 0 0 6px var(--colore-aiuto-tinta);
  }

  .invito {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
  }

  .ascolto.piccolo {
    flex: 0 0 auto;
    min-height: 0;
    flex-direction: row;
    padding: 12px;
  }

  .ascolto.piccolo .cerchio {
    width: 88px;
    height: 88px;
  }

  .avanti :global(.big-button) {
    width: 100%;
    min-height: 120px;
  }

  .griglia {
    display: grid;
    gap: var(--misura-spazio-min);
    grid-template-columns: 1fr 1fr;
    min-height: 0;
  }

  .griglia.n2,
  .griglia.n3,
  .griglia.n4 {
    grid-auto-rows: minmax(0, 1fr);
  }

  .carta {
    position: relative;
    border: 4px solid var(--colore-traccia);
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: var(--misura-bersaglio-min);
    cursor: pointer;
    overflow: hidden;
  }

  .carta :global(img),
  .carta :global(.vuota) {
    flex: 1;
    min-height: 0;
    width: 100%;
    border-radius: var(--misura-raggio-piccolo);
  }

  .carta:disabled {
    cursor: default;
  }

  .giusta {
    border-color: var(--colore-primario);
    background: var(--colore-primario-tinta);
  }

  .spenta {
    opacity: 0.45;
  }

  .spunta {
    position: absolute;
    top: 16px;
    right: 16px;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--colore-primario);
    color: var(--colore-su-colore);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .nome {
    font-size: 40px;
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
  }

  @media (orientation: portrait) {
    .ascolta-e-scegli {
      grid-template-columns: 1fr;
      grid-template-rows: auto minmax(0, 1fr);
    }

    .ascolto {
      min-height: 0;
      flex-direction: row;
      padding: 16px;
    }

    .cerchio {
      width: 112px;
      height: 112px;
    }

    .lato {
      flex-direction: row;
      flex-wrap: wrap;
    }

    .lato > * {
      flex: 1;
    }

    /* In verticale la parola scritta occupa tutta la riga, sopra «Ascolta» e «Avanti». */
    .lato > .scritta {
      flex-basis: 100%;
    }

    .freccia.orizzontale {
      display: none;
    }

    .freccia.verticale {
      display: inline-flex;
    }

    /* Due foto una sopra l'altra: affiancate verrebbero strette e alte. */
    .griglia.n2 {
      grid-template-columns: 1fr;
    }
  }

  /* Smartphone (A11Y-9, decisione L1): tutto in colonna, al massimo 2 foto per riga. */
  @media (max-width: 599px) {
    .ascolta-e-scegli {
      gap: var(--misura-spazio-min);
    }

    .lato {
      flex-direction: column;
      flex-wrap: nowrap;
      gap: var(--misura-spazio-min);
    }

    .lato > *,
    .lato > .scritta {
      flex: none;
    }

    .ascolto,
    .ascolto.piccolo {
      padding: 8px 16px;
      gap: 16px;
    }

    .cerchio,
    .ascolto.piccolo .cerchio {
      width: 72px;
      height: 72px;
    }

    .cerchio :global(svg) {
      width: 44px;
      height: 44px;
    }

    .scritta {
      padding: 0;
      gap: 8px;
    }

    .freccia :global(svg) {
      width: 32px;
      height: 32px;
    }

    .avanti :global(.big-button) {
      min-height: 80px;
    }

    .griglia {
      gap: 24px;
    }

    .carta {
      padding: 12px;
      gap: 8px;
    }

    .spunta {
      top: 8px;
      right: 8px;
      width: 44px;
      height: 44px;
    }

    .spunta :global(svg) {
      width: 28px;
      height: 28px;
    }

    .nome {
      font-size: 28px;
    }
  }
</style>
