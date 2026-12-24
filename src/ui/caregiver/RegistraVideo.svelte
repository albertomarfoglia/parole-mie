<!--
  Video dell'azione per «Azioni» (EX-AZI, decisione I2): registrato con la fotocamera o scelto
  dalla galleria, poi ricompresso nel tablet a 640 px, muto, al massimo 8 secondi.
  Il conto dei secondi lo vede solo il caregiver: per la paziente non ci sono timer.
-->
<script lang="ts">
  import Camera from '@lucide/svelte/icons/camera';
  import Circle from '@lucide/svelte/icons/circle';
  import Square from '@lucide/svelte/icons/square';
  import Video from '@lucide/svelte/icons/video';
  import { fmt, testi } from '../../i18n/it';
  import { DURATA_MASSIMA_S } from './video/formato';
  import {
    apriFotocamera,
    registraDaVideo,
    ricomprimiVideo,
    VideoNonSupportato,
    type RegistrazioneVideo,
  } from './video/registra';

  interface Props {
    video: Blob | undefined;
    oncambia: (video: Blob) => void;
  }

  let { video, oncambia }: Props = $props();
  const t = testi.caregiver.video;

  type Stato = 'fermo' | 'fotocamera' | 'registrazione' | 'elaborazione';
  let stato = $state<Stato>('fermo');
  let errore = $state<string | undefined>(undefined);
  let flusso = $state<MediaStream | undefined>(undefined);
  let dalVivo = $state<HTMLVideoElement | undefined>(undefined);
  let rimasti = $state(DURATA_MASSIMA_S);
  let inputGalleria = $state<HTMLInputElement | undefined>(undefined);
  let inCorso: RegistrazioneVideo | undefined;
  let conto: ReturnType<typeof setInterval> | undefined;

  let url = $state<string | undefined>(undefined);
  $effect(() => {
    const v = video;
    if (!v) return;
    const creato = URL.createObjectURL(v);
    url = creato;
    return () => {
      URL.revokeObjectURL(creato);
      url = undefined;
    };
  });

  $effect(() => {
    if (dalVivo && flusso) {
      dalVivo.srcObject = flusso;
      void dalVivo.play().catch(() => {});
    }
  });

  function chiudiFotocamera(): void {
    clearInterval(conto);
    for (const traccia of flusso?.getTracks() ?? []) traccia.stop();
    flusso = undefined;
  }

  // Se l'editor si chiude, la fotocamera si spegne.
  $effect(() => () => {
    inCorso?.annulla();
    chiudiFotocamera();
  });

  function messaggio(e: unknown, predefinito: string): string | undefined {
    if (e instanceof DOMException && e.name === 'AbortError') return undefined;
    return e instanceof VideoNonSupportato ? t.nonSupportato : predefinito;
  }

  async function fotocamera(): Promise<void> {
    errore = undefined;
    try {
      flusso = await apriFotocamera();
      stato = 'fotocamera';
    } catch {
      errore = t.fotocameraNegata;
    }
  }

  async function inizia(): Promise<void> {
    if (!dalVivo) return;
    stato = 'registrazione';
    rimasti = DURATA_MASSIMA_S;
    conto = setInterval(() => (rimasti = Math.max(0, rimasti - 1)), 1000);
    inCorso = registraDaVideo(dalVivo);
    try {
      const blob = await inCorso.fine;
      oncambia(blob);
    } catch (e) {
      errore = messaggio(e, t.nonSupportato);
    } finally {
      inCorso = undefined;
      chiudiFotocamera();
      stato = 'fermo';
    }
  }

  function annulla(): void {
    inCorso?.annulla();
    chiudiFotocamera();
    stato = 'fermo';
  }

  async function galleria(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    errore = undefined;
    stato = 'elaborazione';
    try {
      oncambia(await ricomprimiVideo(file));
    } catch (err) {
      errore = messaggio(err, t.illeggibile);
    } finally {
      stato = 'fermo';
    }
  }
</script>

<div class="registra-video">
  {#if stato === 'fotocamera' || stato === 'registrazione'}
    <video bind:this={dalVivo} class="schermo" muted playsinline></video>
    <div class="riga">
      {#if stato === 'fotocamera'}
        <button type="button" class="pulsante scuro" onclick={inizia}>
          <Circle size={20} aria-hidden="true" />
          {t.inizia}
        </button>
        <button type="button" class="pulsante" onclick={annulla}>{t.annulla}</button>
      {:else}
        <button type="button" class="pulsante scuro" onclick={() => inCorso?.ferma()}>
          <Square size={20} aria-hidden="true" />
          {t.ferma}
        </button>
        <span class="nota" role="status" aria-label={t.inRegistrazione}>
          {fmt(t.secondi, { secondi: String(rimasti) })}
        </span>
      {/if}
    </div>
  {:else}
    {#if stato === 'elaborazione'}
      <p class="nota" role="status">{t.elaborazione}</p>
    {:else if url && video}
      <video
        class="schermo"
        src={url}
        controls
        muted
        playsinline
        aria-label={t.anteprima}
        data-testid="anteprima-video"
      ></video>
      <span class="nota">
        {fmt(t.dimensione, {
          mb: (video.size / 1_000_000).toLocaleString('it', { maximumFractionDigits: 2 }),
        })}
      </span>
    {:else}
      <p class="nota">{t.nessuno}</p>
    {/if}
    <div class="riga">
      <button
        type="button"
        class="pulsante"
        disabled={stato === 'elaborazione'}
        onclick={fotocamera}
      >
        <Camera size={22} aria-hidden="true" />
        {video ? t.registraDiNuovo : t.registra}
      </button>
      <button
        type="button"
        class="pulsante"
        disabled={stato === 'elaborazione'}
        onclick={() => inputGalleria?.click()}
      >
        <Video size={22} aria-hidden="true" />
        {t.galleria}
      </button>
    </div>
  {/if}
  <input
    bind:this={inputGalleria}
    type="file"
    accept="video/*"
    hidden
    data-testid="video-galleria"
    onchange={galleria}
  />
  {#if errore}<p class="avviso" role="alert">{errore}</p>{/if}
</div>

<style>
  .registra-video {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px 18px;
    border-radius: 14px;
    background: var(--colore-sfondo);
  }

  .schermo {
    width: 100%;
    max-width: 480px;
    border-radius: 12px;
    background: var(--colore-testo);
  }

  .avviso {
    margin: 0;
  }
</style>
