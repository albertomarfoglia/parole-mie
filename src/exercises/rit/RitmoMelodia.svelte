<!--
  «Ritmo e melodia» (EX-RIT, SYL-3, decisione J7), ispirato alla Melodic Intonation Therapy.
  Tre passi, una sola azione principale ciascuno:
  1. «Ascolta»: le sillabe si cantano su due note e si illuminano, poi si sente la parola;
  2. «Insieme»: il canto riparte e lei tocca il tamburo a ogni battito (ogni tocco va bene);
  3. «Tocca a te»: la dice da sola battendo il tamburo, poi «Detta!» o «Ancora».
  Alla fine la parola si vede e si sente (FB-1). Niente tempo da rispettare (A11Y-6).
  Se il caregiver ha registrato le sillabe, a ogni battito si sente la sillaba sopra la nota,
  più piana; senza registrazione resta la nota. In alto tre segni, che non sono pulsanti,
  mostrano in quale passo si è: qui il tablet non ascolta, l'esito è «Detta!» o «Ancora».
-->
<script lang="ts">
  import SegnoAzione from '../../ui/components/SegnoAzione.svelte';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Check from '@lucide/svelte/icons/check';
  import Drum from '@lucide/svelte/icons/drum';
  import Speech from '@lucide/svelte/icons/speech';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import { onMount } from 'svelte';
  import { fermaRiproduzione, riproduci } from '../../audio/riproduttore';
  import { getDb } from '../../data/db';
  import { leggiMedia } from '../../data/repository/media';
  import { audioDellaSillaba } from '../../domain/sillabeAudio';
  import { battitoTamburo, notaCanto } from '../../audio/suoni';
  import { riproduciMedia } from '../../audio/voci';
  import type { EsitoEsercizio } from '../../domain/esercizi/esito';
  import {
    BATTITO_MS,
    esitoRitmo,
    noteDi,
    passiDelLivello,
    sillabeVisibili,
    type PassoRitmo,
  } from '../../domain/esercizi/ritmo';
  import type { Livello } from '../../domain/livelli';
  import type { Word } from '../../domain/types';
  import { testi } from '../../i18n/it';
  import BigButton from '../../ui/components/BigButton.svelte';
  import ImmagineMedia from '../../ui/components/ImmagineMedia.svelte';
  import { avviaFesta, diciComplimento, type ContestoFesta } from '../../ui/patient/festa';

  interface Props {
    parola: Word;
    livello: Livello;
    contesto: ContestoFesta;
    onesito: (esito: EsitoEsercizio) => void;
    onavanti: () => void;
  }

  let { parola, livello, contesto, onesito, onavanti }: Props = $props();
  const t = testi.esercizi;
  // La sessione rimonta il componente a ogni passo: parola e livello restano fissi.
  // svelte-ignore state_referenced_locally
  const passi = passiDelLivello(livello);
  // svelte-ignore state_referenced_locally
  const note = noteDi(parola.syllables);

  let indice = $state(0);
  const passo = $derived<PassoRitmo | 'fine'>(passi[indice] ?? 'fine');
  /** Sillaba che si sta cantando; -1 a riposo. */
  let accesa = $state(-1);
  let cantando = $state(false);
  /** Il canto del passo è finito: compare «Avanti». */
  let sentito = $state(false);
  let colpi = $state(0);
  let chiuso = false;
  let timer: ReturnType<typeof setTimeout>[] = [];
  /** Le voci delle sillabe, lette una volta sola, così partono puntuali sul battito. */
  let voci: (Blob | undefined)[] = [];

  /** I tre segni del passo: icona e nome, senza tocco. */
  const SEGNI = [
    { id: 'ascolta', icona: Volume2, nome: t.ritmo.passi.ascolta },
    { id: 'insieme', icona: Drum, nome: t.ritmo.passi.insieme },
    { id: 'tocca', icona: Speech, nome: t.ritmo.passi.tocca },
  ] as const;
  const segni = $derived(
    SEGNI.filter((s) => passi.includes(s.id)).map((s) => ({
      ...s,
      stato: passo === s.id ? 'ora' : passi.indexOf(s.id) < indice ? 'fatto' : 'dopo',
    })),
  );

  const vediSillabe = $derived(passo === 'fine' || sillabeVisibili(livello, passo));

  function fermaCanto(): void {
    timer.forEach(clearTimeout);
    timer = [];
    if (cantando) fermaRiproduzione();
    accesa = -1;
    cantando = false;
  }

  /** Canta le sillabe a ritmo; con `parolaDopo` poi si sente la parola intera. */
  function canta(parolaDopo: boolean): Promise<void> {
    fermaCanto();
    cantando = true;
    return new Promise((risolvi) => {
      note.forEach((n, i) => {
        timer.push(
          setTimeout(() => {
            if (chiuso) return;
            accesa = i;
            const voce = voci[i];
            notaCanto(n.alta, undefined, voce !== undefined);
            if (voce) void riproduci(voce);
          }, n.inizioMs),
        );
      });
      timer.push(
        setTimeout(async () => {
          accesa = -1;
          if (parolaDopo && !chiuso) await riproduciMedia(parola.audioWordId);
          cantando = false;
          risolvi();
        }, note.length * BATTITO_MS),
      );
    });
  }

  async function ascolta(): Promise<void> {
    await canta(true);
    if (!chiuso) sentito = true;
  }

  function tamburo(): void {
    colpi++;
    if (contesto.soundsOn) battitoTamburo();
  }

  function prossimo(): void {
    fermaCanto();
    fermaRiproduzione();
    sentito = false;
    indice++;
    // «Insieme»: il canto riparte da solo, lei batte con il tamburo.
    if (passi[indice] === 'insieme') {
      timer.push(setTimeout(() => void ascolta(), 600));
    }
  }

  let esito = $state<EsitoEsercizio | undefined>(undefined);

  function autovaluta(detta: boolean): void {
    fermaCanto();
    esito = esitoRitmo(detta);
    indice = passi.length;
    onesito(esito);
    if (detta) avviaFesta('piccolo', contesto);
    void (async () => {
      const finita = await riproduciMedia(parola.audioWordId);
      if (finita && !chiuso && detta) await diciComplimento(contesto);
    })();
  }

  function avanti(): void {
    chiuso = true;
    fermaCanto();
    fermaRiproduzione();
    onavanti();
  }

  onMount(() => {
    void Promise.all(
      parola.syllables.map(async (_s, i) => {
        const id = audioDellaSillaba(parola, i);
        return id ? (await leggiMedia(getDb(), id))?.blob : undefined;
      }),
    ).then((v) => (voci = v));
    if (passi[0] === 'insieme') timer.push(setTimeout(() => void ascolta(), 600));
    return () => {
      chiuso = true;
      fermaCanto();
    };
  });
</script>

<div class="ritmo" data-testid="ritmo" data-passo={passo}>
  {#if passo !== 'fine'}
    <ol class="segni" aria-label={t.ritmo.passiNome}>
      {#each segni as s (s.id)}
        <li class={['segno', s.stato]} aria-current={s.stato === 'ora' ? 'step' : undefined}>
          <span class="nome-passo">
            <s.icona size={30} strokeWidth={2.5} aria-hidden="true" /><span class="testo-passo">
              {s.nome}
            </span>
          </span>
        </li>
      {/each}
    </ol>
  {/if}
  <div class="foto">
    <ImmagineMedia sorgente={parola.imageId} alt="" />
    {#if parola.kind === 'verb'}<SegnoAzione />{/if}
  </div>

  <div class="lavoro">
    {#if vediSillabe}
      <ol class="sillabe" aria-label={t.ritmo.sillabe} lang="it">
        {#each note as n, i (i)}
          <li class={['sillaba', { alta: n.alta, accesa: accesa === i }]}>{n.sillaba}</li>
        {/each}
      </ol>
    {/if}

    {#if passo === 'fine'}
      <p class="parola" lang="it">{parola.text.toLocaleUpperCase('it')}</p>
      <div class="azioni">
        <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={avanti} />
      </div>
    {:else}
      {#if passo !== 'ascolta'}
        {#key colpi}
          <button
            type="button"
            class={['tamburo', { battito: accesa >= 0, colpo: colpi > 0 }]}
            onclick={tamburo}
          >
            <Drum size={72} strokeWidth={2.2} aria-hidden="true" />
            <span class="etichetta">{t.ritmo.tamburo}</span>
          </button>
        {/key}
      {/if}

      <div class="azioni">
        {#if passo === 'ascolta' && !sentito}
          <BigButton
            etichetta={t.ascolta}
            icona={Volume2}
            disabilitato={cantando}
            onclick={() => void ascolta()}
          />
        {:else if passo === 'tocca'}
          <BigButton etichetta={t.detta} icona={Check} onclick={() => autovaluta(true)} />
          <BigButton
            etichetta={t.ancora}
            icona={RotateCcw}
            variante="secondario"
            onclick={() => autovaluta(false)}
          />
        {:else if sentito}
          <BigButton etichetta={t.avanti} icona={ArrowRight} onclick={prossimo} />
        {/if}
      </div>
    {/if}
  </div>
</div>

<style>
  .ritmo {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(240px, 0.7fr) 1fr;
    grid-template-rows: auto minmax(0, 1fr);
    gap: 32px;
    min-height: 0;
  }

  .foto {
    position: relative;
    min-height: 0;
    display: flex;
    border-radius: var(--misura-raggio);
    background: var(--colore-superficie);
    padding: 20px;
  }

  .foto :global(img),
  .foto :global(.vuota) {
    flex: 1;
    min-height: 0;
    width: 100%;
  }

  .lavoro {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 40px;
    min-height: 0;
  }

  .sillabe {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: flex-end;
    gap: var(--misura-spazio-min);
  }

  .sillaba {
    min-width: 120px;
    min-height: 96px;
    padding: 0 16px;
    box-sizing: border-box;
    border-radius: var(--misura-raggio-piccolo);
    border: 4px solid var(--colore-bordo);
    background: var(--colore-superficie);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: var(--misura-testo-parola);
    font-weight: 700;
    transition:
      transform 200ms ease-out,
      background 200ms ease-out;
  }

  /* La sillaba con la nota alta sta un po' più su: si vede la melodia. */
  .sillaba.alta {
    margin-bottom: 28px;
  }

  .sillaba.accesa {
    border-color: var(--colore-ascolto);
    background: var(--colore-ascolto-tinta);
    transform: scale(1.1);
  }

  .tamburo {
    width: 200px;
    height: 200px;
    border-radius: 50%;
    border: none;
    background: var(--colore-aiuto);
    color: var(--colore-testo);
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    font-family: inherit;
  }

  .tamburo.battito {
    box-shadow: 0 0 0 12px var(--colore-aiuto-tinta);
  }

  .tamburo.colpo {
    animation: colpo 250ms ease-out;
  }

  @keyframes colpo {
    50% {
      transform: scale(0.94);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tamburo.colpo {
      animation: none;
    }

    .sillaba {
      transition: none;
    }
  }

  .etichetta {
    font-size: var(--misura-testo-etichetta);
    font-weight: 700;
  }

  .azioni {
    display: flex;
    gap: var(--misura-spazio-min);
    justify-content: center;
  }

  .parola {
    margin: 0;
    font-size: var(--misura-testo-parola);
    font-weight: 700;
    letter-spacing: 0.04em;
  }

  /*
   * I tre passi: una riga di avanzamento, non pulsanti. Niente bordo né riempimento, così non
   * si confondono con «Ascolta» o «Tocca»: il passo in corso è blu e sottolineato.
   */
  .segni {
    grid-column: 1 / -1;
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12px;
  }

  .segno {
    display: inline-flex;
    align-items: center;
    color: var(--colore-testo-secondario);
    font-size: var(--misura-testo-etichetta);
  }

  .nome-passo {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding-bottom: 4px;
    border-bottom: 4px solid transparent;
  }

  .segno + .segno::before {
    content: '›';
    margin-right: 12px;
    color: var(--colore-bordo);
    font-weight: 700;
  }

  .segno.ora {
    color: var(--colore-ascolto-inchiostro);
    font-weight: 700;
  }

  .segno.ora .nome-passo {
    border-bottom-color: var(--colore-ascolto-forte);
  }

  .segno.fatto {
    color: var(--colore-ascolto-inchiostro);
  }

  @media (orientation: portrait) {
    .ritmo {
      grid-template-columns: 1fr;
      grid-template-rows: auto minmax(0, 0.8fr) auto;
    }
  }

  /*
   * Smartphone (A11Y-9, decisione L1): dei passi si legge solo quello in corso (gli altri
   * restano icone), tamburo e sillabe più piccoli, «Detta!» e «Ancora» affiancati con l'icona sopra.
   */
  @media (max-width: 599px) {
    .ritmo {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr) auto;
      gap: 12px;
    }

    .segni {
      gap: 8px;
    }

    .segno + .segno::before {
      margin-right: 8px;
    }

    .segno:not(.ora) .testo-passo {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .foto {
      padding: 12px;
    }

    .lavoro {
      gap: var(--misura-spazio-min);
    }

    .sillaba {
      min-width: 80px;
      min-height: 72px;
      padding: 0 8px;
    }

    .sillaba.alta {
      margin-bottom: 20px;
    }

    .tamburo {
      width: 136px;
      height: 136px;
      gap: 4px;
    }

    .tamburo :global(svg) {
      width: 52px;
      height: 52px;
    }

    .azioni {
      align-self: stretch;
    }

    .azioni :global(.big-button) {
      flex: 1;
      min-width: 0;
    }

    .azioni :global(.big-button:not(:only-child)) {
      flex-direction: column;
      gap: 4px;
      padding: 8px 12px;
    }

    .azioni :global(.big-button:not(:only-child) svg) {
      width: 32px;
      height: 32px;
    }
  }
</style>
