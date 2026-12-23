<!-- Tastierino numerico per il PIN: cifre grandi, nessun campo di testo da toccare. -->
<script lang="ts">
  import Delete from '@lucide/svelte/icons/delete';
  import { fmt, testi } from '../../i18n/it';
  import { LUNGHEZZA_PIN } from '../../domain/pin';

  interface Props {
    titolo: string;
    errore?: string | undefined;
    oncompleto: (pin: string) => void;
  }

  let { titolo, errore, oncompleto }: Props = $props();
  let cifre = $state('');

  function premi(c: string): void {
    if (cifre.length >= LUNGHEZZA_PIN) return;
    cifre += c;
    if (cifre.length === LUNGHEZZA_PIN) {
      const pin = cifre;
      cifre = '';
      oncompleto(pin);
    }
  }

  function cancella(): void {
    cifre = cifre.slice(0, -1);
  }
</script>

<div class="pin">
  <h2>{titolo}</h2>
  <div
    class="pallini"
    role="status"
    aria-label={fmt(testi.caregiver.pin.cifreInserite, { n: cifre.length })}
  >
    {#each Array.from({ length: LUNGHEZZA_PIN }, (_, i) => i) as i (i)}
      <span class={['pallino', { pieno: i < cifre.length }]}></span>
    {/each}
  </div>
  {#if errore}<p class="errore" role="alert">{errore}</p>{/if}
  <div class="tasti">
    {#each ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as c (c)}
      <button type="button" onclick={() => premi(c)}>{c}</button>
    {/each}
    <span></span>
    <button type="button" onclick={() => premi('0')}>0</button>
    <button type="button" aria-label={testi.caregiver.pin.cancellaCifra} onclick={cancella}>
      <Delete size={32} aria-hidden="true" />
    </button>
  </div>
</div>

<style>
  .pin {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
  }

  h2 {
    margin: 0;
    font-size: 28px;
  }

  .pallini {
    display: flex;
    gap: 20px;
  }

  .pallino {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 3px solid var(--colore-testo);
  }

  .pallino.pieno {
    background: var(--colore-testo);
  }

  .errore {
    margin: 0;
    color: var(--colore-aiuto-inchiostro);
    font-weight: 700;
  }

  .tasti {
    display: grid;
    grid-template-columns: repeat(3, 88px);
    gap: 16px;
  }

  .tasti button {
    height: 80px;
    font-size: 36px;
    font-weight: 700;
    border-radius: 20px;
    border: 2px solid var(--colore-bordo);
    background: var(--colore-superficie);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .tasti button:active {
    background: var(--colore-traccia);
  }
</style>
