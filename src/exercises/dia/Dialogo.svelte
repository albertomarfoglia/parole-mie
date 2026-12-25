<!--
  Dialogo personale (EX-DIA, SCR-1, SCR-2, decisione I4).
  1. «Leggiamo insieme»: le battute scorrono con la voce del caregiver e la parola che si sente
     si illumina (in proporzione alle sillabe, senza allineamento vero). Se le battute non
     stanno tutte nello schermo, l'elenco segue da solo quella che si sente: niente
     scorrimento a mano (A11Y-3).
  2. «Ora tu!»: per ogni battuta sua si sente prima quella dell'altra persona, poi lei la
     ripete con l'aiuto del suo livello: testo intero, solo le prime parole, solo la foto.
     «Aiuto» mostra e fa sentire la battuta intera. Dopo «Detta!» o «Ancora» la battuta giusta
     si vede e si sente sempre (FB-1).
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Check from '@lucide/svelte/icons/check';
  import Lightbulb from '@lucide/svelte/icons/lightbulb';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import { onMount } from 'svelte';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { riproduciConAvanzamento, riproduciMedia } from '../../audio/voci';
  import {
    AIUTO_PER_LIVELLO,
    esitoDialogo,
    inizioBattuta,
    parolaAttiva,
    tempiParole,
  } from '../../domain/esercizi/dialogo';
  import type { EsitoEsercizio } from '../../domain/esercizi/esito';
  import type { Livello } from '../../domain/livelli';
  import type { Dialogue } from '../../domain/types';
  import { fmt, perGenere, testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';

  interface Props {
    dialogo: Dialogue;
    livello: Livello;
    contesto: ContestoFesta;
    onesito: (esito: EsitoEsercizio) => void;
    onavanti: () => void;
  }

  let { dialogo, livello, contesto, onesito, onavanti }: Props = $props();
  const t = testi.esercizi;

  // La sessione rimonta il componente a ogni passo: il dialogo non cambia durante l'esercizio.
  // svelte-ignore state_referenced_locally
  const righe = dialogo.lines.map((b) => ({ ...b, tempi: tempiParole(b.text) }));
  /** Indici delle battute sue, nell'ordine del dialogo. */
  const sue = righe.flatMap((b, i) => (b.who === 'lei' ? [i] : []));
  // Senza foto, il livello «solo la foto» mostra le prime parole.
  // svelte-ignore state_referenced_locally
  const aiutoBase =
    AIUTO_PER_LIVELLO[livello] === 'foto' && !dialogo.imageId
      ? 'inizio'
      : AIUTO_PER_LIVELLO[livello];

  type Fase = 'insieme' | 'ripeti' | 'risposta' | 'fine';
  let fase = $state<Fase>('insieme');
  let ascoltato = $state(false);
  /** Battuta che si sente in «Leggiamo insieme», e a che punto è. */
  let suona = $state(-1);
  let frazione = $state(0);
  /** Posizione in `sue` durante la ripetizione. */
  let turno = $state(0);
  let aiutoChiesto = $state(false);
  let esiti = $state<{ detta: boolean; aiuto: boolean }[]>([]);
  let chiuso = false;
  let elenco = $state<HTMLOListElement | undefined>(undefined);

  // La battuta che si sente resta sempre in vista, al centro se le battute non c'entrano.
  $effect(() => {
    const i = suona;
    if (!elenco || i < 0) return;
    const fumetto = elenco.children[i];
    if (!(fumetto instanceof HTMLElement)) return;
    const centro = fumetto.offsetTop - (elenco.clientHeight - fumetto.offsetHeight) / 2;
    const calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    // `scrollTo` può mancare fuori dai browser veri (per esempio nei test con jsdom).
    elenco.scrollTo?.({ top: Math.max(0, centro), behavior: calmo ? 'auto' : 'smooth' });
  });

  const attuale = $derived(sue[turno] ?? -1);
  const battuta = $derived(righe[attuale]);
  const precedente = $derived(attuale > 0 ? righe[attuale - 1] : undefined);
  const mostraTutto = $derived(aiutoBase === 'tutto' || aiutoChiesto || fase !== 'ripeti');

  async function leggiInsieme(): Promise<void> {
    for (const [i, b] of righe.entries()) {
      if (chiuso) return;
      suona = i;
      frazione = 0;
      const finita = await riproduciConAvanzamento(b.audioId, (f) => (frazione = f));
      if (!finita) {
        suona = -1;
        return;
      }
    }
    suona = -1;
    ascoltato = true;
  }

  function sentiPrecedente(): void {
    const p = precedente;
    if (p?.who === 'altro') void riproduciMedia(p.audioId);
  }

  function iniziaRipetizione(): void {
    fermaRiproduzione();
    suona = -1;
    fase = 'ripeti';
    sentiPrecedente();
  }

  function aiuto(): void {
    aiutoChiesto = true;
    void riproduciMedia(battuta?.audioId);
  }

  function dici(detta: boolean): void {
    esiti = [...esiti, { detta, aiuto: aiutoChiesto }];
    fase = 'risposta';
    void riproduciMedia(battuta?.audioId);
  }

  function prossima(): void {
    if (turno + 1 < sue.length) {
      turno++;
      aiutoChiesto = false;
      fase = 'ripeti';
      sentiPrecedente();
      return;
    }
    fase = 'fine';
    const esito = esitoDialogo(esiti);
    onesito(esito);
    avviaFesta(esito.result === 'said' ? 'medio' : 'piccolo', contesto);
    if (esito.result === 'said' && esito.hintsUsed === 0) void diciComplimento(contesto);
  }

  function avanti(): void {
    chiuso = true;
    fermaRiproduzione();
    onavanti();
  }

  onMount(() => () => {
    chiuso = true;
  });
</script>

{#snippet parole(riga: (typeof righe)[number], i: number)}
  {#each riga.tempi as p, j (j)}
    <span class={['parola', { attiva: suona === i && parolaAttiva(riga.tempi, frazione) === j }]}>
      <!-- Lo spazio nel testo tiene separate le parole anche per i lettori di schermo. -->
      {`${p.parola} `}
    </span>
  {/each}
{/snippet}

<div class="dialogo" data-testid="dialogo" data-fase={fase} data-turno={turno}>
  <aside class="scena">
    {#if dialogo.imageId}
      <div class="foto"><ImmagineMedia sorgente={dialogo.imageId} alt="" /></div>
    {/if}
    <p class="titolo" lang="it">{dialogo.title}</p>
  </aside>

  <section class="corpo">
    {#if fase === 'insieme'}
      <p class="invito">{t.leggiInsieme}</p>
      <ol class="battute" aria-label={t.dialogo} bind:this={elenco} data-testid="battute-insieme">
        {#each righe as b, i (i)}
          <li class={['fumetto', b.who, { suona: suona === i }]} lang="it">
            {@render parole(b, i)}
          </li>
        {/each}
      </ol>
      <div class="azioni">
        <BigButton
          etichetta={t.ascolta}
          icona={Volume2}
          variante={ascoltato ? 'secondario' : 'ascolto'}
          onclick={() => void leggiInsieme()}
        />
        {#if ascoltato}
          <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={iniziaRipetizione} />
        {/if}
      </div>
    {:else if fase === 'ripeti' || fase === 'risposta'}
      <p class="invito" aria-label={fmt(t.battutaDi, { n: turno + 1, totale: sue.length })}>
        {t.oraTu}
      </p>
      <ol class="battute" aria-label={t.dialogo}>
        {#if precedente?.who === 'altro'}
          <li class="fumetto altro" lang="it">{precedente.text}</li>
        {/if}
        <li class={['fumetto', 'lei', 'sua']} lang="it" data-testid="battuta-sua">
          {#if mostraTutto}
            {battuta?.text}
          {:else if aiutoBase === 'inizio'}
            {inizioBattuta(battuta?.text ?? '')}
          {:else if dialogo.imageId}
            <span class="solo-foto"><ImmagineMedia sorgente={dialogo.imageId} alt="" /></span>
          {/if}
        </li>
      </ol>
      <div class="azioni">
        {#if fase === 'ripeti'}
          {#if mostraTutto}
            <BigButton
              etichetta={t.ascolta}
              icona={Volume2}
              variante="secondario"
              onclick={() => void riproduciMedia(battuta?.audioId)}
            />
          {:else}
            <BigButton
              etichetta={t.aiuto}
              icona={Lightbulb}
              variante="secondario"
              onclick={aiuto}
            />
          {/if}
          <BigButton etichetta={t.detta} icona={Check} onclick={() => dici(true)} />
          <BigButton
            etichetta={t.ancora}
            icona={RotateCcw}
            variante="secondario"
            onclick={() => dici(false)}
          />
        {:else}
          <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={prossima} />
        {/if}
      </div>
    {:else}
      <p class="invito">{perGenere(testi.paziente.brava, contesto.patientGender)}</p>
      <div class="azioni">
        <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
      </div>
    {/if}
  </section>
</div>

<style>
  .dialogo {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(180px, 0.26fr) 1fr;
    gap: 32px;
    min-height: 0;
  }

  .scena {
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    min-height: 0;
  }

  .foto {
    width: 100%;
    max-width: 280px;
  }

  .titolo {
    margin: 0;
    font-size: 36px;
    font-weight: 700;
    text-align: center;
  }

  .corpo {
    display: flex;
    flex-direction: column;
    gap: var(--misura-spazio-min);
    min-height: 0;
  }

  .invito {
    margin: 0;
    font-size: 36px;
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
  }

  .battute {
    flex: 1;
    min-height: 0;
    /* Si scorre solo dal codice, per seguire la battuta che si sente. */
    overflow: hidden;
    position: relative;
    margin: 0;
    /* Spazio per il bordo e l'evidenziazione della prima e dell'ultima battuta. */
    padding: 6px 4px;
    list-style: none;
    display: flex;
    flex-direction: column;
    /* «safe»: se le battute non c'entrano, la prima resta in alto e non viene tagliata. */
    justify-content: safe center;
    gap: 12px;
  }

  .fumetto {
    flex: none;
    max-width: 92%;
    padding: 12px 22px;
    border-radius: 28px;
    font-size: var(--misura-testo-etichetta);
    line-height: 1.3;
    background: var(--colore-superficie);
    border: 3px solid var(--colore-bordo);
    align-self: flex-start;
  }

  .fumetto.lei {
    align-self: flex-end;
    background: var(--colore-primario-tinta);
    border-color: var(--colore-primario);
  }

  .fumetto.suona {
    border-color: var(--colore-ascolto);
  }

  .fumetto.sua {
    font-size: var(--misura-testo-parola);
    font-weight: 700;
    color: var(--colore-primario-inchiostro);
    min-width: 40%;
  }

  .parola {
    display: inline-block;
    margin-right: 0.28em;
    border-radius: 8px;
    transition: background-color 120ms;
  }

  .parola.attiva {
    background: var(--colore-ascolto-forte);
    color: var(--colore-su-colore);
    box-shadow: 0 0 0 4px var(--colore-ascolto-forte);
  }

  .solo-foto {
    display: block;
    width: 160px;
  }

  .azioni {
    display: flex;
    justify-content: center;
    gap: var(--misura-spazio-min);
  }

  .azioni :global(.big-button) {
    min-width: 200px;
    min-height: 112px;
  }

  /*
   * In orizzontale, durante «Leggiamo insieme», «Ascolta» e «Avanti» vanno nella colonna della
   * scena: così le battute hanno tutta l'altezza e sui tablet più bassi c'entrano intere.
   */
  @media (orientation: landscape) {
    .dialogo[data-fase='insieme'] {
      grid-template-columns: minmax(220px, 0.28fr) 1fr;
      grid-template-rows: auto minmax(0, 1fr) auto;
      grid-template-areas:
        'scena invito'
        'scena battute'
        'azioni battute';
      row-gap: var(--misura-spazio-min);
    }

    .dialogo[data-fase='insieme'] .scena {
      grid-area: scena;
    }

    .dialogo[data-fase='insieme'] .corpo {
      display: contents;
    }

    .dialogo[data-fase='insieme'] .invito {
      grid-area: invito;
    }

    .dialogo[data-fase='insieme'] .battute {
      grid-area: battute;
    }

    .dialogo[data-fase='insieme'] .azioni {
      grid-area: azioni;
      flex-direction: column;
    }

    .dialogo[data-fase='insieme'] .azioni :global(.big-button) {
      min-width: 0;
      width: 100%;
      min-height: 96px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .parola {
      transition: none;
    }
  }

  @media (orientation: portrait) {
    .dialogo {
      grid-template-columns: 1fr;
      grid-template-rows: auto minmax(0, 1fr);
    }

    .scena {
      flex-direction: row;
      padding: 12px 20px;
    }

    .foto {
      max-width: 120px;
    }

    .azioni {
      flex-wrap: wrap;
    }

    .azioni :global(.big-button) {
      min-width: 0;
      flex: 1;
    }
  }

  /*
   * Smartphone (A11Y-9, decisione L1): scena piccola, pulsanti in due colonne con l'icona sopra
   * la parola; con tre pulsanti il primo occupa tutta la riga.
   */
  @media (max-width: 599px) {
    .dialogo {
      gap: 12px;
    }

    .scena {
      padding: 8px 16px;
      gap: 12px;
    }

    .foto {
      max-width: 56px;
    }

    .titolo,
    .invito {
      font-size: 28px;
    }

    .corpo {
      gap: 12px;
    }

    .battute {
      gap: 8px;
    }

    .fumetto {
      max-width: 100%;
      padding: 8px 16px;
      border-radius: 20px;
    }

    .solo-foto {
      width: 96px;
    }

    .azioni {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: var(--misura-spazio-min);
    }

    .azioni :global(.big-button) {
      width: 100%;
      min-width: 0;
      min-height: var(--misura-bersaglio-min);
      flex-direction: column;
      gap: 4px;
      padding: 8px 12px;
    }

    .azioni :global(.big-button svg) {
      width: 32px;
      height: 32px;
    }

    .azioni :global(.big-button:only-child),
    .azioni :global(.big-button:first-child:nth-last-child(3)) {
      grid-column: 1 / -1;
      flex-direction: row;
      gap: 16px;
    }
  }
</style>
