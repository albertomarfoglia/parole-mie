<!--
  Ingresso nell'area caregiver (CARE-1): PIN da scegliere al primo accesso, poi da inserire.
  Se la paziente arriva qui per sbaglio, il pulsante grande «Indietro» la riporta alla home.
-->
<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import { fmt, testi } from '../../i18n/it';
  import { FRASE_REIMPOSTA, fraseReimpostaCorretta, verificaPin } from '../../domain/pin';
  import { pinImpostato } from '../../domain/impostazioni';
  import { getDb } from '../../data/db';
  import { leggiImpostazioni, salvaImpostazioni } from '../../data/repository/impostazioni';
  import { creaTemiIniziali } from '../../data/repository/temi';
  import BigButton from '../components/BigButton.svelte';
  import { vai } from '../router.svelte';
  import { sblocca } from './accesso.svelte';
  import PinPad from './PinPad.svelte';
  import SceltaPin from './SceltaPin.svelte';

  type Modo = 'caricamento' | 'inserisci' | 'scegli' | 'reimposta';
  let modo = $state<Modo>('caricamento');
  let impronta = '';
  let errore = $state<string | undefined>(undefined);
  let frase = $state('');
  let tentativo = $state(0);

  $effect(() => {
    void leggiImpostazioni(getDb()).then((s) => {
      impronta = s.pinHash;
      modo = pinImpostato(s) ? 'inserisci' : 'scegli';
    });
  });

  async function inserito(pin: string): Promise<void> {
    if (await verificaPin(pin, impronta)) {
      sblocca();
    } else {
      errore = testi.caregiver.pin.sbagliato;
      tentativo++;
    }
  }

  async function scelto(nuova: string): Promise<void> {
    const db = getDb();
    await salvaImpostazioni(db, { pinHash: nuova });
    await creaTemiIniziali(db, testi.caregiver.temi.iniziali);
    sblocca();
  }

  function reimposta(): void {
    if (fraseReimpostaCorretta(frase)) {
      frase = '';
      modo = 'scegli';
    }
  }
</script>

<main class="accesso">
  <div class="indietro">
    <BigButton
      etichetta={testi.caregiver.pin.indietro}
      icona={ArrowLeft}
      variante="secondario"
      onclick={() => vai({ nome: 'home' })}
    />
  </div>

  <section class="contenuto">
    {#if modo === 'inserisci'}
      {#key tentativo}
        <PinPad titolo={testi.caregiver.pin.inserisci} {errore} oncompleto={inserito} />
      {/key}
      <button type="button" class="collegamento" onclick={() => (modo = 'reimposta')}>
        {testi.caregiver.pin.dimenticato}
      </button>
    {:else if modo === 'scegli'}
      <SceltaPin onscelto={scelto} />
    {:else if modo === 'reimposta'}
      <h2>{testi.caregiver.pin.reimpostaTitolo}</h2>
      <p>{fmt(testi.caregiver.pin.reimpostaSpiega, { frase: FRASE_REIMPOSTA })}</p>
      <input
        class="campo"
        bind:value={frase}
        autocomplete="off"
        aria-label={testi.caregiver.pin.reimpostaTitolo}
      />
      <div class="riga">
        <button type="button" class="pulsante" onclick={() => (modo = 'inserisci')}>
          {testi.caregiver.pin.annulla}
        </button>
        <button
          type="button"
          class="pulsante primario"
          disabled={!fraseReimpostaCorretta(frase)}
          onclick={reimposta}
        >
          {testi.caregiver.pin.reimpostaConferma}
        </button>
      </div>
    {/if}
    {#if modo !== 'caricamento'}
      <p class="nota">{testi.caregiver.pin.nota}</p>
    {/if}
  </section>
</main>

<style>
  .accesso {
    min-height: 100dvh;
    padding: 32px;
    display: flex;
    flex-direction: column;
    gap: 24px;
    font-size: 22px;
  }

  .contenuto {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 20px;
    max-width: 640px;
    margin: 0 auto;
    text-align: center;
  }

  h2 {
    margin: 0;
  }

  .collegamento {
    background: none;
    border: none;
    color: var(--colore-ascolto-inchiostro);
    text-decoration: underline;
    font-size: 22px;
    min-height: 48px;
    cursor: pointer;
  }

  .nota {
    color: var(--colore-testo-secondario);
    font-size: 18px;
  }

  .campo {
    font: inherit;
    font-size: 24px;
    padding: 12px 16px;
    min-height: 56px;
    width: 100%;
    border: 2px solid var(--colore-bordo);
    border-radius: 12px;
    text-transform: uppercase;
  }

  .riga {
    display: flex;
    gap: 16px;
  }

  .pulsante {
    min-height: 56px;
    padding: 0 28px;
    font-size: 22px;
    font-weight: 700;
    border-radius: 14px;
    border: 2px solid var(--colore-bordo);
    background: var(--colore-superficie);
    cursor: pointer;
  }

  .pulsante.primario {
    background: var(--colore-primario);
    border-color: var(--colore-primario);
    color: var(--colore-su-colore);
  }

  .pulsante:disabled {
    opacity: 0.5;
  }
</style>
