<!--
  Riconoscimento vocale nelle Impostazioni (ASR-1, ASR-4, PERF-4, decisioni J1, J5):
  scarica o togli il modello, accendi l'ascolto, scegli la soglia, fai la taratura.
  Il modello si scarica solo se il caregiver lo chiede; poi resta nel tablet.
-->
<script lang="ts">
  import { cancellaModello, modelloPronto } from '../../asr/modello';
  import { soglieProposte, sogliaValida } from '../../domain/asr';
  import type { Settings } from '../../domain/types';
  import { testi } from '../../i18n/it';
  import Taratura from './Taratura.svelte';

  interface Props {
    impostazioni: Pick<Settings, 'asrEnabled' | 'asrThreshold'>;
    onsalva: (modifiche: Partial<Pick<Settings, 'asrEnabled' | 'asrThreshold'>>) => void;
  }

  let { impostazioni, onsalva }: Props = $props();
  const t = testi.caregiver.impostazioni.asr;

  let pronto = $state<boolean | undefined>(undefined);
  let stato = $state<'fermo' | 'preparo' | 'errore'>('fermo');
  let microfonoNegato = $state(false);
  let inTaratura = $state(false);

  const virgola = (n: number): string => n.toFixed(2).replace('.', ',');

  $effect(() => {
    void modelloPronto().then((p) => (pronto = p));
  });

  async function scarica(): Promise<void> {
    stato = 'preparo';
    try {
      const vosk = await import('../../asr/vosk');
      await vosk.caricaModello();
      pronto = await modelloPronto();
      stato = pronto ? 'fermo' : 'errore';
    } catch {
      stato = 'errore';
    }
  }

  async function togli(): Promise<void> {
    if (!confirm(t.togliConferma)) return;
    const vosk = await import('../../asr/vosk');
    await vosk.chiudiModello();
    await cancellaModello();
    onsalva({ asrEnabled: false });
    pronto = false;
  }

  async function cambiaAttivo(attivo: boolean): Promise<void> {
    microfonoNegato = false;
    if (attivo) {
      const vosk = await import('../../asr/vosk');
      if (!(await vosk.chiediMicrofono())) {
        microfonoNegato = true;
        onsalva({ asrEnabled: false });
        return;
      }
    }
    onsalva({ asrEnabled: attivo });
  }
</script>

<fieldset class="scheda" data-testid="riconoscimento">
  <legend>{t.titolo}</legend>
  <p class="nota">{t.nota}</p>

  {#if pronto === false}
    {#if stato === 'preparo'}
      <p class="nota" role="status">{t.inPreparazione}</p>
    {:else}
      <div>
        <button type="button" class="pulsante primario" onclick={scarica}>{t.scarica}</button>
        <p class="nota">{t.scaricaNota}</p>
      </div>
      {#if stato === 'errore'}<p class="avviso" role="status">{t.errore}</p>{/if}
    {/if}
  {:else if pronto}
    <p class="nota" role="status">{t.pronto}</p>
    <label class="scelta">
      <input
        type="checkbox"
        checked={impostazioni.asrEnabled}
        onchange={(e) => void cambiaAttivo(e.currentTarget.checked)}
      />
      {t.attivo}
    </label>
    {#if microfonoNegato}<p class="avviso" role="status">{t.microfonoNegato}</p>{/if}

    <label>
      <span class="etichetta">{t.soglia}</span>
      <select
        class="campo numero"
        value={sogliaValida(impostazioni.asrThreshold)}
        onchange={(e) => onsalva({ asrThreshold: sogliaValida(Number(e.currentTarget.value)) })}
      >
        {#each soglieProposte() as soglia (soglia)}
          <option value={soglia}>{virgola(soglia)}</option>
        {/each}
      </select>
    </label>
    <p class="nota">{t.sogliaNota}</p>

    <div>
      <span class="etichetta">{t.taratura}</span>
      <p class="nota">{t.taraturaNota}</p>
      {#if inTaratura}
        <Taratura
          soglia={sogliaValida(impostazioni.asrThreshold)}
          onusa={(soglia) => {
            onsalva({ asrThreshold: soglia });
            inTaratura = false;
          }}
          onchiudi={() => (inTaratura = false)}
        />
      {:else}
        <button type="button" class="pulsante" onclick={() => (inTaratura = true)}>
          {t.taraturaInizia}
        </button>
      {/if}
    </div>

    <button type="button" class="pulsante" onclick={togli}>{t.togli}</button>
  {/if}
</fieldset>
