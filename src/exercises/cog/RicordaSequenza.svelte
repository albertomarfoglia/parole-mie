<!--
  «Ricorda la sequenza» (COG-SEQ, mockup 10): si illuminano 2, 3 o 4 foto una dopo l'altra,
  poi la paziente le tocca nello stesso ordine. Non verbale. «Rivedi» rimostra la sequenza
  senza penalità. Senza errori (decisione H3): una foto sbagliata non conta come toccata e
  quella giusta si illumina in arancio; conta come aiuto. Colore del modulo cognitivo (COG-6).
-->
<script lang="ts">
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Eye from '@lucide/svelte/icons/eye';
  import Hand from '@lucide/svelte/icons/hand';
  import { onMount } from 'svelte';
  import { fermaRiproduzione } from '../../audio/riproduttore';
  import type { EsitoEsercizio } from '../../domain/esercizi/esito';
  import {
    esitoSequenza,
    inizioSequenza,
    passoSequenza,
    type StatoSequenza,
  } from '../../domain/esercizi/sequenza';
  import type { Livello } from '../../domain/livelli';
  import { fmt, perGenere, testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';

  interface Props {
    /** Foto tra cui scegliere (id dei media). */
    foto: string[];
    livello: Livello;
    contesto: ContestoFesta;
    onesito: (esito: EsitoEsercizio) => void;
    onavanti: () => void;
  }

  let { foto, livello, contesto, onesito, onavanti }: Props = $props();
  const t = testi.esercizi;
  /** Quanto resta illuminata ogni foto, e la pausa tra una e l'altra. */
  const ACCESA_MS = 1000;
  const SPENTA_MS = 350;

  // La sessione rimonta il componente a ogni giro: le foto non cambiano durante l'esercizio.
  // svelte-ignore state_referenced_locally
  let stato = $state<StatoSequenza>(inizioSequenza(foto, livello));
  let mostra = $state(true);
  let accesa = $state<string | undefined>(undefined);
  let attese: ReturnType<typeof setTimeout>[] = [];
  let chiuso = false;

  function aspetta(ms: number): Promise<void> {
    return new Promise((risolvi) => attese.push(setTimeout(risolvi, ms)));
  }

  async function mostraSequenza(): Promise<void> {
    mostra = true;
    await aspetta(600);
    for (const id of stato.ordine) {
      if (chiuso) return;
      accesa = id;
      await aspetta(ACCESA_MS);
      accesa = undefined;
      await aspetta(SPENTA_MS);
    }
    mostra = false;
  }

  function rivedi(): void {
    if (mostra || stato.finito) return;
    void mostraSequenza();
  }

  /** Numero della foto nella sequenza, se è già stata toccata. */
  function numeroDi(id: string): number | undefined {
    const i = stato.ordine.indexOf(id);
    return i >= 0 && i < stato.toccate ? i + 1 : undefined;
  }

  function tocca(id: string): void {
    if (mostra || stato.finito || numeroDi(id) !== undefined) return;
    stato = passoSequenza(stato, id);
    if (!stato.finito) return;
    const esito = esitoSequenza(stato);
    onesito(esito);
    avviaFesta(esito.hintsUsed === 0 ? 'medio' : 'piccolo', contesto);
    if (esito.hintsUsed === 0) void diciComplimento(contesto);
  }

  function avanti(): void {
    chiuso = true;
    fermaRiproduzione();
    onavanti();
  }

  onMount(() => {
    void mostraSequenza();
    return () => {
      chiuso = true;
      attese.forEach(clearTimeout);
      attese = [];
    };
  });
</script>

<div
  class="ricorda"
  data-testid="ricorda"
  data-fase={stato.finito ? 'fine' : mostra ? 'mostra' : 'tocca'}
>
  <div class="lato">
    {#if stato.finito}
      <p class="titolo">{perGenere(testi.paziente.brava, contesto.patientGender)}</p>
      <div class="avanti">
        <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
      </div>
    {:else if mostra}
      <p class="titolo guarda"><Eye size={48} aria-hidden="true" />{t.guarda}</p>
    {:else}
      <p class="titolo"><Hand size={48} aria-hidden="true" />{t.toccaTu}</p>
      <ol
        class="cerchi"
        aria-label={fmt(t.toccate, { n: stato.toccate, totale: stato.ordine.length })}
      >
        {#each stato.ordine.map((_id, i) => i) as i (i)}
          <li class={['cerchio', { fatto: i < stato.toccate }]}>{i + 1}</li>
        {/each}
      </ol>
      <BigButton etichetta={t.rivedi} icona={Eye} variante="secondario" onclick={rivedi} />
    {/if}
  </div>

  <div class={['griglia', `n${stato.griglia.length}`]}>
    {#each stato.griglia as id, i (id)}
      <button
        type="button"
        class={[
          'carta',
          {
            accesa: accesa === id,
            toccata: numeroDi(id) !== undefined,
            suggerita: stato.suggerita === id,
          },
        ]}
        aria-label={fmt(t.foto, { n: i + 1 })}
        disabled={mostra || stato.finito}
        onclick={() => tocca(id)}
      >
        <ImmagineMedia sorgente={id} alt="" />
        {#if numeroDi(id) !== undefined}
          <span class="numero" aria-hidden="true">{numeroDi(id)}</span>
        {/if}
      </button>
    {/each}
  </div>
</div>

<style>
  .ricorda {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(240px, 0.35fr) 1fr;
    gap: 32px;
    min-height: 0;
  }

  .lato {
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 32px;
  }

  .titolo {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-size: 40px;
    font-weight: 700;
    color: var(--colore-cognitivo-inchiostro);
    text-align: center;
  }

  .cerchi {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    gap: 16px;
  }

  .cerchio {
    width: 64px;
    height: 64px;
    box-sizing: border-box;
    border-radius: 50%;
    border: 3px dashed var(--colore-cognitivo);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
    color: var(--colore-cognitivo-inchiostro);
  }

  .cerchio.fatto {
    border: none;
    background: var(--colore-cognitivo);
    color: var(--colore-su-colore);
  }

  .avanti :global(.big-button) {
    min-width: 240px;
    min-height: 112px;
  }

  .griglia {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-auto-rows: minmax(0, 1fr);
    gap: var(--misura-spazio-min);
    min-height: 0;
  }

  .griglia.n3,
  .griglia.n4 {
    grid-template-columns: repeat(2, 1fr);
  }

  .carta {
    position: relative;
    border: 4px solid var(--colore-traccia);
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 16px;
    display: flex;
    min-height: var(--misura-bersaglio-min);
    cursor: pointer;
    overflow: hidden;
    transition:
      border-color 150ms,
      background-color 150ms;
  }

  .carta:disabled {
    cursor: default;
  }

  .carta :global(img),
  .carta :global(.vuota) {
    flex: 1;
    min-height: 0;
    width: 100%;
    border-radius: var(--misura-raggio-piccolo);
  }

  .accesa,
  .toccata {
    border-color: var(--colore-cognitivo);
    background: var(--colore-cognitivo-tinta);
  }

  .accesa {
    transform: scale(1.03);
  }

  /* La foto giusta si illumina in arancio, il colore degli aiuti (H3). */
  .suggerita {
    border-color: var(--colore-aiuto);
    background: var(--colore-aiuto-tinta);
  }

  .numero {
    position: absolute;
    top: 12px;
    left: 12px;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background: var(--colore-cognitivo);
    color: var(--colore-su-colore);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
  }

  @media (prefers-reduced-motion: reduce) {
    .carta {
      transition: none;
    }

    .accesa {
      transform: none;
    }
  }

  @media (orientation: portrait) {
    .ricorda {
      grid-template-columns: 1fr;
      grid-template-rows: auto minmax(0, 1fr);
    }

    .lato {
      flex-direction: row;
      flex-wrap: wrap;
      padding: 16px;
      gap: 24px;
    }

    .griglia,
    .griglia.n3,
    .griglia.n4 {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  /* Smartphone (A11Y-9, decisione L1): riquadro in alto compatto, foto 2 per riga. */
  @media (max-width: 599px) {
    .ricorda {
      gap: 16px;
    }

    .lato {
      padding: 8px 16px;
      gap: 8px 24px;
    }

    .titolo {
      font-size: 32px;
    }

    .titolo :global(svg) {
      width: 36px;
      height: 36px;
    }

    .cerchi {
      gap: 8px;
    }

    .cerchio {
      width: 48px;
      height: 48px;
    }

    .avanti :global(.big-button) {
      min-width: 0;
      min-height: 80px;
    }

    .carta {
      padding: 8px;
    }

    .numero {
      top: 6px;
      left: 6px;
      width: 40px;
      height: 40px;
    }
  }
</style>
