<!--
  «Ascolta e fermati» (COG-ASF, decisione I5): le parole arrivano una alla volta, solo a voce;
  la paziente tocca «Eccola!» quando sente una persona di famiglia (al livello 3 anche le
  parole di un tema, con un rumore di fondo leggero). Parte quando lo decide lei.
  Nessuna penalità: un tocco fuori tempo non fa niente, i nomi passati senza tocco si mostrano
  alla fine, senza giudizio. Colore del modulo cognitivo (COG-6).
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Ear from '@lucide/svelte/icons/ear';
  import Hand from '@lucide/svelte/icons/hand';
  import Play from '@lucide/svelte/icons/play';
  import Star from '@lucide/svelte/icons/star';
  import { onMount, untrack } from 'svelte';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import { avviaRumore, suonoMorbido } from '../../audio/suoni';
  import { riproduciMedia } from '../../audio/voci';
  import {
    esitoAscolto,
    INTERVALLO_PER_LIVELLO,
    persi,
    preparaSerie,
    toccaEccola,
    type StatoAscolto,
  } from '../../domain/esercizi/ascoltaFermati';
  import type { EsitoEsercizio } from '../../domain/esercizi/esito';
  import type { Livello } from '../../domain/livelli';
  import type { Theme, Word } from '../../domain/types';
  import { fmt, perGenere, testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';

  interface Props {
    /** Parole attive della sessione: le persone sono i bersagli. */
    parole: readonly Word[];
    temi: readonly Theme[];
    livello: Livello;
    contesto: ContestoFesta;
    /** Con la pausa della sessione le parole si fermano, e ripartono alla ripresa. */
    inPausa?: boolean;
    onesito: (esito: EsitoEsercizio) => void;
    onavanti: () => void;
  }

  let { parole, temi, livello, contesto, inPausa = false, onesito, onavanti }: Props = $props();
  const t = testi.esercizi;
  /** Persone mostrate nella regola, in alto. */
  const PERSONE_NELLA_REGOLA = 4;

  // La sessione rimonta il componente a ogni giro: le props non cambiano durante l'esercizio.
  // svelte-ignore state_referenced_locally
  const serie = preparaSerie(parole, livello);
  // svelte-ignore state_referenced_locally
  const intervallo = INTERVALLO_PER_LIVELLO[livello];
  // svelte-ignore state_referenced_locally
  const persone = parole.filter((p) => p.kind === 'name').slice(0, PERSONE_NELLA_REGOLA);
  // svelte-ignore state_referenced_locally
  const tema = temi.find((x) => x.id === serie.tema);

  type Fase = 'pronti' | 'ascolto' | 'fine';
  let fase = $state<Fase>('pronti');
  let corrente = $state(-1);
  let stato = $state<StatoAscolto>({ presi: [] });
  let scintilla = $state(0);
  let attesa: ReturnType<typeof setTimeout> | undefined;
  let spegniRumore: (() => void) | undefined;
  let chiuso = false;

  const mancati = $derived(fase === 'fine' ? persi(stato, serie).map((i) => serie.parole[i]) : []);

  function prossima(): void {
    if (chiuso || inPausa) return;
    const i = corrente + 1;
    if (i >= serie.parole.length) {
      finisci();
      return;
    }
    corrente = i;
    void riproduciMedia(serie.parole[i]?.audioWordId);
    attesa = setTimeout(prossima, intervallo);
  }

  function inizia(): void {
    fase = 'ascolto';
    if (livello === 3 && contesto.soundsOn) spegniRumore = avviaRumore();
    attesa = setTimeout(prossima, 600);
  }

  function eccola(): void {
    if (fase !== 'ascolto' || corrente < 0) return;
    const prima = stato.presi.length;
    stato = toccaEccola(stato, serie, corrente);
    if (stato.presi.length === prima) return;
    scintilla++;
    if (contesto.soundsOn) suonoMorbido();
  }

  function finisci(): void {
    spegniRumore?.();
    spegniRumore = undefined;
    fase = 'fine';
    const esito = esitoAscolto(stato, serie);
    onesito(esito);
    avviaFesta(esito.hintsUsed === 0 ? 'medio' : 'piccolo', contesto);
    if (esito.hintsUsed === 0) void diciComplimento(contesto);
  }

  // Pausa: si ferma il giro; alla ripresa riparte dalla parola dopo. Conta solo il passaggio
  // da una condizione all'altra, non il cambio di fase.
  let eraInPausa = false;
  $effect(() => {
    const ora = inPausa;
    untrack(() => {
      if (ora && !eraInPausa) {
        clearTimeout(attesa);
        fermaRiproduzione();
      } else if (!ora && eraInPausa && fase === 'ascolto') {
        attesa = setTimeout(prossima, intervallo);
      }
      eraInPausa = ora;
    });
  });

  function avanti(): void {
    chiuso = true;
    fermaRiproduzione();
    onavanti();
  }

  onMount(() => () => {
    chiuso = true;
    clearTimeout(attesa);
    spegniRumore?.();
  });
</script>

<div class="ascolta-fermati" data-testid="ascolta-fermati" data-fase={fase} data-parola={corrente}>
  <section class="regola" aria-label={t.toccaQuando}>
    <p class="titolo"><Ear size={44} aria-hidden="true" />{t.toccaQuando}</p>
    <ul class="bersagli">
      {#each persone as p (p.id)}
        <li class="bersaglio">
          <ImmagineMedia sorgente={p.imageId} alt="" />
          <span class="etichetta" lang="it">{p.text}</span>
        </li>
      {/each}
      {#if tema}
        <li class="bersaglio tema">
          <ImmagineMedia sorgente={tema.imageId} alt="" />
          <span class="etichetta" lang="it">{tema.name}</span>
        </li>
      {/if}
    </ul>
  </section>

  <section class="azione">
    {#if fase === 'pronti'}
      <p class="sotto">{t.ascoltaBene}</p>
      <div class="grande">
        <BigButton etichetta={t.ascolta} icona={Play} variante="cognitivo" onclick={inizia} />
      </div>
    {:else if fase === 'ascolto'}
      <ol
        class="avanzamento"
        aria-label={fmt(t.paroleAscoltate, { n: corrente + 1, totale: serie.parole.length })}
      >
        {#each serie.parole.map((_p, i) => i) as i (i)}
          <li class={['punto', { passato: i <= corrente }]}></li>
        {/each}
      </ol>
      {#key scintilla}
        <div class={['grande', { scintilla: scintilla > 0 }]}>
          <BigButton etichetta={t.eccola} icona={Hand} variante="cognitivo" onclick={eccola} />
        </div>
      {/key}
      <p class="stelle" aria-label={fmt(t.presi, { n: stato.presi.length })}>
        {#each stato.presi as i (i)}<Star size={44} fill="currentColor" aria-hidden="true" />{/each}
      </p>
    {:else}
      <p class="titolo">{perGenere(testi.paziente.brava, contesto.patientGender)}</p>
      {#if mancati.length > 0}
        <p class="sotto">{t.cerano}</p>
        <ul class="bersagli mancati">
          {#each mancati as p, i (i)}
            {#if p}
              <li class="bersaglio">
                <ImmagineMedia sorgente={p.imageId} alt="" />
                <span class="etichetta" lang="it">{p.text}</span>
              </li>
            {/if}
          {/each}
        </ul>
      {/if}
      <div class="grande">
        <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
      </div>
    {/if}
  </section>
</div>

<style>
  .ascolta-fermati {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(260px, 0.4fr) 1fr;
    gap: 32px;
    min-height: 0;
  }

  .regola,
  .azione {
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
    min-height: 0;
  }

  .titolo {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-size: 36px;
    font-weight: 700;
    color: var(--colore-cognitivo-inchiostro);
    text-align: center;
  }

  .sotto {
    margin: 0;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
    color: var(--colore-testo);
  }

  .bersagli {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    width: 100%;
  }

  .bersaglio {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    border: 3px solid var(--colore-cognitivo);
    border-radius: var(--misura-raggio-piccolo);
    background: var(--colore-cognitivo-tinta);
    padding: 8px;
  }

  .bersaglio :global(img),
  .bersaglio :global(.vuota) {
    width: 100%;
    max-width: 120px;
  }

  .etichetta {
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
    text-align: center;
  }

  .mancati {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    max-width: 560px;
  }

  .mancati .bersaglio {
    padding: 8px 4px;
  }

  .grande :global(.big-button) {
    min-width: 320px;
    min-height: 160px;
    font-size: 40px;
  }

  .scintilla :global(.big-button) {
    animation: scintilla 600ms ease-out;
  }

  @keyframes scintilla {
    0% {
      box-shadow: 0 0 0 0 color-mix(in srgb, var(--colore-aiuto) 80%, transparent);
    }

    100% {
      box-shadow: 0 0 0 32px transparent;
    }
  }

  .avanzamento {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    gap: 10px;
  }

  .punto {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--colore-traccia);
  }

  .punto.passato {
    background: var(--colore-cognitivo);
  }

  .stelle {
    margin: 0;
    min-height: 48px;
    display: flex;
    gap: 8px;
    color: var(--colore-aiuto);
  }

  @media (prefers-reduced-motion: reduce) {
    .scintilla :global(.big-button) {
      animation: none;
    }
  }

  @media (orientation: portrait) {
    .ascolta-fermati {
      grid-template-columns: 1fr;
      grid-template-rows: auto minmax(0, 1fr);
    }

    .bersagli {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }

    .bersaglio :global(img),
    .bersaglio :global(.vuota) {
      max-width: 90px;
    }

    .bersagli.mancati {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  /* Smartphone (A11Y-9, decisione L1): parole da ascoltare 2 per riga, pulsante grande a misura. */
  @media (max-width: 599px) {
    .ascolta-fermati {
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
    }

    .regola,
    .azione {
      padding: 12px 16px;
      gap: 12px;
    }

    .titolo {
      font-size: 28px;
    }

    .titolo :global(svg) {
      width: 32px;
      height: 32px;
      flex: none;
    }

    /* Etichette con una piccola foto accanto, che vanno a capo da sole. */
    .bersagli,
    .bersagli.mancati {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
    }

    .bersaglio,
    .mancati .bersaglio {
      flex-direction: row;
      gap: 6px;
      padding: 4px 10px 4px 6px;
    }

    .bersaglio :global(img),
    .bersaglio :global(.vuota) {
      width: 36px;
      flex: none;
    }

    .grande :global(.big-button) {
      min-width: 0;
      width: 100%;
      min-height: 120px;
      font-size: 36px;
    }
  }
</style>
