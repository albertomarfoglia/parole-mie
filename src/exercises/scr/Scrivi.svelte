<!--
  «Scrivi» (EX-SCR, Copy and Recall Treatment, mockup 07): la paziente copia la parola 3 volte
  con il modello visibile, poi la scrive a memoria e la ripete ad alta voce.
  Senza errori (decisione H3): una lettera sbagliata non viene scritta e il tasto giusto si
  illumina; nella scrittura a memoria conta come aiuto. Per questo non c'è il tasto per
  cancellare. Tastiera a lettere grandi (H2): QWERTY in orizzontale, alfabetica in verticale,
  tasti ≥ 72 px con spazio di 12 px (eccezione ad A11Y-2).
-->
<script lang="ts">
  import SegnoAzione from '../../ui/components/SegnoAzione.svelte';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Speech from '@lucide/svelte/icons/speech';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import { onMount } from 'svelte';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { riproduciMedia } from '../../audio/voci';
  import type { EsitoEsercizio } from '../../domain/esercizi/esito';
  import {
    caratteri,
    COPIE,
    esitoScrivi,
    inizioScrivi,
    passoScrivi,
    righeTastiera,
    type DisposizioneTastiera,
    type StatoScrivi,
  } from '../../domain/esercizi/scrivi';
  import type { Word } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';
  import { eTelefono } from '../../ui/schermo';

  interface Props {
    parola: Word;
    contesto: ContestoFesta;
    onesito: (esito: EsitoEsercizio) => void;
    onavanti: () => void;
  }

  let { parola, contesto, onesito, onavanti }: Props = $props();
  const t = testi.esercizi;
  // La sessione rimonta il componente a ogni passo: la parola non cambia durante l'esercizio.
  // svelte-ignore state_referenced_locally
  let stato = $state<StatoScrivi>(inizioScrivi(parola.text));
  const lettere = $derived(caratteri(parola.text));
  let disposizione = $state<DisposizioneTastiera>('orizzontale');
  const righe = $derived(righeTastiera(parola.text, disposizione));
  let chiuso = false;

  function ascolta(): void {
    void riproduciMedia(parola.audioWordId);
  }

  function tocca(tasto: string): void {
    const prima = stato.fase;
    stato = passoScrivi(stato, parola.text, tasto);
    // Finita una copia o la copia intera, si risente la parola.
    if (stato.fase === 'memoria' && prima === 'copia') ascolta();
    if (stato.fase !== 'fine' || prima === 'fine') return;
    const esito = esitoScrivi(stato);
    onesito(esito);
    avviaFesta(esito.hintsUsed === 0 ? 'medio' : 'piccolo', contesto);
    void (async () => {
      const finita = await riproduciMedia(parola.audioWordId);
      if (finita && !chiuso && esito.hintsUsed === 0) await diciComplimento(contesto);
    })();
  }

  function avanti(): void {
    chiuso = true;
    fermaRiproduzione();
    onavanti();
  }

  /** In una casella: la lettera scritta, oppure vuota. Le lettere automatiche si vedono sempre. */
  function inCasella(i: number): string {
    const c = lettere[i] ?? '';
    if (stato.fase === 'fine' || i < stato.scritte) return c;
    return /\p{L}/u.test(c) ? '' : c;
  }

  onMount(() => {
    const mq = window.matchMedia('(orientation: portrait)');
    const cambia = (): void => {
      disposizione = eTelefono() ? 'telefono' : mq.matches ? 'verticale' : 'orizzontale';
    };
    cambia();
    mq.addEventListener('change', cambia);
    ascolta();
    return () => {
      chiuso = true;
      mq.removeEventListener('change', cambia);
    };
  });
</script>

<div class="scrivi" data-testid="scrivi" data-fase={stato.fase}>
  <div class="alto">
    <div class="foto">
      <ImmagineMedia sorgente={parola.imageId} alt="" />
      {#if parola.kind === 'verb'}<SegnoAzione />{/if}
    </div>
    <div class="parola">
      <div class="riga-modello">
        {#if stato.fase === 'copia'}
          <p class="modello" lang="it" data-testid="modello">{lettere.join('')}</p>
        {/if}
        <button type="button" class="ascolto" aria-label={t.ascolta} onclick={ascolta}>
          <Volume2 size={40} strokeWidth={2.5} aria-hidden="true" />
        </button>
        {#if stato.fase === 'copia'}
          <span
            class="copie"
            role="img"
            aria-label={fmt(t.copie, { n: stato.copie + 1, totale: COPIE })}
          >
            {#each Array.from({ length: COPIE }, (_v, i) => i) as i (i)}
              <span class={['copia', { fatta: i < stato.copie, attuale: i === stato.copie }]}
              ></span>
            {/each}
          </span>
        {/if}
      </div>
      <ol class="caselle" aria-label={t.parolaScritta} lang="it">
        {#each lettere.map((_c, i) => i) as i (i)}
          <li
            class={[
              'casella',
              {
                piena: inCasella(i) !== '',
                prossima: stato.fase !== 'fine' && i === stato.scritte,
              },
            ]}
          >
            {inCasella(i)}
          </li>
        {/each}
      </ol>
      {#if stato.fase === 'fine'}
        <p class="invito"><Speech size={40} aria-hidden="true" />{t.ripetila}</p>
      {/if}
    </div>
  </div>

  {#if stato.fase === 'fine'}
    <div class="avanti">
      <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
    </div>
  {:else}
    <div class="tastiera" role="group" aria-label={t.tastiera}>
      {#each righe as riga, r (r)}
        <div class="riga">
          {#each riga as tasto (tasto)}
            <button
              type="button"
              class={['tasto', { suggerito: stato.suggerito === tasto }]}
              lang="it"
              onclick={() => tocca(tasto)}
            >
              {tasto}
            </button>
          {/each}
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .scrivi {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 24px;
    min-height: 0;
  }

  .alto {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(160px, 0.3fr) 1fr;
    gap: 24px;
  }

  .foto {
    position: relative;
    display: flex;
    min-height: 0;
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 16px;
  }

  .foto :global(img),
  .foto :global(.vuota) {
    flex: 1;
    min-height: 0;
    width: 100%;
  }

  .parola {
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 16px 24px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 16px;
    min-width: 0;
  }

  .riga-modello {
    display: flex;
    align-items: center;
    gap: 24px;
    min-height: var(--misura-bersaglio-min);
  }

  .modello {
    margin: 0;
    font-size: var(--misura-testo-parola);
    font-weight: 700;
    letter-spacing: 0.12em;
    color: var(--colore-testo-secondario);
  }

  .ascolto {
    width: var(--misura-bersaglio-min);
    height: var(--misura-bersaglio-min);
    flex: none;
    border: none;
    border-radius: 50%;
    background: var(--colore-ascolto-forte);
    color: var(--colore-su-colore);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .copie {
    margin-left: auto;
    display: inline-flex;
    gap: 10px;
  }

  .copia {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--colore-traccia);
  }

  .copia.attuale {
    box-shadow: inset 0 0 0 3px var(--colore-primario);
    background: transparent;
  }

  .copia.fatta {
    background: var(--colore-primario);
  }

  .caselle {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .casella {
    width: 64px;
    height: 80px;
    box-sizing: border-box;
    border: 3px dashed var(--colore-bordo);
    border-radius: var(--misura-raggio-piccolo);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: var(--misura-testo-parola);
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
  }

  .casella.prossima {
    border-color: var(--colore-ascolto);
  }

  .casella.piena {
    border: 3px solid var(--colore-primario);
    background: var(--colore-primario-tinta);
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

  .tastiera {
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .riga {
    display: flex;
    justify-content: center;
    gap: 12px;
  }

  .tasto {
    width: 92px;
    min-width: var(--misura-bersaglio-min);
    height: 80px;
    flex: 0 1 auto;
    border: 2px solid var(--colore-bordo);
    border-radius: var(--misura-raggio-piccolo);
    background: var(--colore-sfondo);
    color: var(--colore-testo);
    font-family: inherit;
    font-size: 36px;
    font-weight: 700;
    cursor: pointer;
  }

  /* Il tasto giusto si illumina in arancio, il colore degli aiuti (H3). */
  .tasto.suggerito {
    border-color: var(--colore-aiuto);
    background: var(--colore-aiuto-tinta);
    animation: richiamo 900ms ease-in-out 2;
  }

  @keyframes richiamo {
    50% {
      transform: scale(1.08);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tasto.suggerito {
      animation: none;
    }
  }

  .avanti {
    display: flex;
    justify-content: center;
  }

  .avanti :global(.big-button) {
    min-width: 280px;
    min-height: 112px;
  }

  @media (orientation: portrait) {
    .alto {
      grid-template-columns: 1fr;
      grid-template-rows: minmax(0, 1fr) auto;
    }

    .tasto {
      width: 96px;
    }
  }

  /*
   * Smartphone (A11Y-9, decisione L2): in alto una riga con la foto piccola, «Ascolta» e le copie,
   * sotto il modello e le caselle; poi la tastiera di 9 o 12 tasti, 3 per riga.
   */
  @media (max-width: 599px) {
    .scrivi {
      gap: 16px;
    }

    .alto {
      flex: none;
      display: grid;
      grid-template-columns: 88px var(--misura-bersaglio-min) 1fr;
      grid-template-areas:
        'foto ascolto copie'
        'modello modello modello'
        'caselle caselle caselle'
        'invito invito invito';
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border-radius: var(--misura-raggio);
      background: var(--colore-superficie);
    }

    .parola,
    .riga-modello {
      display: contents;
    }

    .foto {
      grid-area: foto;
      width: 88px;
      height: 88px;
      padding: 0;
    }

    .ascolto {
      grid-area: ascolto;
    }

    .copie {
      grid-area: copie;
      justify-self: end;
    }

    .modello {
      grid-area: modello;
      font-size: 48px;
      letter-spacing: 0.04em;
      line-height: 1.1;
      overflow-wrap: anywhere;
    }

    .caselle {
      grid-area: caselle;
      gap: 6px;
    }

    .casella {
      width: 44px;
      height: 64px;
      font-size: 40px;
    }

    .invito {
      grid-area: invito;
    }

    .tastiera {
      align-self: center;
      padding: 12px;
    }

    .tasto {
      width: 88px;
      height: var(--misura-bersaglio-min);
      flex: none;
    }

    .avanti :global(.big-button) {
      width: 100%;
      min-width: 0;
      min-height: 88px;
    }
  }
</style>
