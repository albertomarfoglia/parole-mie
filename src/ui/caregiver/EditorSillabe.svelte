<!-- Sillabe proposte (SYL-1): si toccano per correggerle, si salvano solo se ricompongono la parola. -->
<script lang="ts">
  import { testi } from '../../i18n/it';
  import { sillabeCoerenti } from '../../domain/sillabe';

  interface Props {
    testo: string;
    sillabe: readonly string[];
    oncambia: (sillabe: string[]) => void;
  }

  let { testo, sillabe, oncambia }: Props = $props();
  const t = testi.caregiver.editor;

  let inModifica = $state(false);
  let bozza = $state('');
  const proposte = $derived(
    bozza
      .split('-')
      .map((s) => s.trim())
      .filter((s) => s !== ''),
  );
  const valide = $derived(sillabeCoerenti(testo, proposte));

  function apri(): void {
    bozza = sillabe.join('-');
    inModifica = true;
  }

  function applica(): void {
    if (!valide) return;
    oncambia(proposte);
    inModifica = false;
  }
</script>

{#if inModifica}
  <div class="modifica">
    <input class="campo" bind:value={bozza} aria-label={t.sillabeCampo} autocomplete="off" />
    <button type="button" class="pulsante primario" disabled={!valide} onclick={applica}>
      {t.applica}
    </button>
    <button type="button" class="pulsante" onclick={() => (inModifica = false)}>{t.annulla}</button>
    <p class={valide ? 'nota' : 'avviso'} role={valide ? undefined : 'alert'}>
      {valide ? t.sillabeCampo : t.sillabeErrate}
    </p>
  </div>
{:else}
  <div class="pillole">
    {#each sillabe as s, i (i)}
      <button type="button" class="pillola" onclick={apri}>{s}</button>
    {/each}
  </div>
{/if}

<style>
  .modifica {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }

  .modifica input {
    flex: 1;
    min-width: 200px;
  }

  .modifica p {
    width: 100%;
    margin: 0;
  }

  .pillole {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    min-height: 56px;
  }

  .pillola {
    min-height: 56px;
    min-width: 72px;
    padding: 0 20px;
    font: inherit;
    font-size: 24px;
    font-weight: 700;
    border-radius: 12px;
    border: 2px solid var(--colore-primario);
    background: var(--colore-primario-tinta);
    color: var(--colore-primario-inchiostro);
    cursor: pointer;
  }
</style>
