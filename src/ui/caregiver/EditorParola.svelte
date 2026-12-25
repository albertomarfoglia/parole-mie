<!--
  Aggiungi o modifica una parola (CARE-2, CARE-3, mockup 05): foto con ritaglio quadrato,
  parola, tema, tipo, sillabe correggibili, audio della parola e della sillaba iniziale, e
  facoltativamente delle altre sillabe (per «Ritmo e melodia» e «Componi», decisione J7).
-->
<script lang="ts">
  import Camera from '@lucide/svelte/icons/camera';
  import ImageIcon from '@lucide/svelte/icons/image';
  import { fmt, testi } from '../../i18n/it';
  import { ritaglioIniziale, type Ritaglio } from '../../domain/ritaglio';
  import { sillaba } from '../../domain/sillabe';
  import type { Theme, Word } from '../../domain/types';
  import { getDb } from '../../data/db';
  import { eliminaMediaNonUsati, leggiMedia, salvaMedia } from '../../data/repository/media';
  import {
    aggiornaParola,
    aggiungiParola,
    eliminaParola,
    leggiParola,
  } from '../../data/repository/parole';
  import { elencoTemi } from '../../data/repository/temi';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { vai } from '../router.svelte';
  import EditorSillabe from './EditorSillabe.svelte';
  import FotoRitaglio from './foto/FotoRitaglio.svelte';
  import { apriImmagine, esportaRitaglio } from './foto/immagine';
  import RegistraAudio from './RegistraAudio.svelte';
  import RegistraVideo from './RegistraVideo.svelte';

  interface Props {
    id?: string;
  }

  let { id }: Props = $props();
  const t = testi.caregiver.editor;
  const db = getDb();

  let esistente = $state<Word | undefined>(undefined);
  let temi = $state<Theme[]>([]);
  let testo = $state('');
  let themeId = $state('');
  let kind = $state<Word['kind']>('noun');
  let active = $state(true);
  let sillabe = $state<string[]>([]);
  let sillabeManuali = $state(false);
  let foto = $state<{ immagine: ImageBitmap; ritaglio: Ritaglio } | undefined>(undefined);
  let audioParola = $state<Blob | undefined>(undefined);
  let audioSillaba = $state<Blob | undefined>(undefined);
  let video = $state<Blob | undefined>(undefined);
  let videoNuovo = false;
  let audioParolaNuovo = false;
  let audioSillabaNuovo = false;
  /**
   * Le altre sillabe, allineate a `sillabe` (al posto 0 c'è la sillaba iniziale, registrata
   * sopra). Se le sillabe cambiano, restano solo le registrazioni delle sillabe rimaste uguali.
   */
  type AudioSillaba = { sillaba: string; blob?: Blob; id: string | null; nuovo: boolean };
  let altre = $state<AudioSillaba[]>([]);
  let sillabePerse = $state(false);

  function impostaSillabe(nuove: string[]): void {
    const prima = altre;
    altre = nuove.map((s, i) => {
      const a = prima[i];
      return i > 0 && a?.sillaba === s ? a : { sillaba: s, id: null, nuovo: false };
    });
    if (prima.some((a, i) => i > 0 && a.blob && altre[i] !== a)) sillabePerse = true;
    sillabe = nuove;
  }
  let errori = $state<string[]>([]);
  let fotoErrore = $state(false);
  let salvataggio = $state(false);
  let inputFotocamera = $state<HTMLInputElement | undefined>(undefined);
  let inputGalleria = $state<HTMLInputElement | undefined>(undefined);

  $effect(() => {
    void (async () => {
      temi = await elencoTemi(db);
      if (!id) {
        themeId = temi[0]?.id ?? '';
        return;
      }
      const w = await leggiParola(db, id);
      if (!w) return vai({ nome: 'caregiver', scheda: 'parole' });
      esistente = w;
      testo = w.text;
      themeId = w.themeId;
      kind = w.kind;
      active = w.active;
      sillabe = [...w.syllables];
      sillabeManuali = true;
      altre = await Promise.all(
        w.syllables.map(async (s, i) => {
          const idSillaba = i > 0 ? (w.audioSyllableIds?.[i] ?? null) : null;
          const blob = idSillaba ? (await leggiMedia(db, idSillaba))?.blob : undefined;
          return {
            sillaba: s,
            id: blob ? idSillaba : null,
            nuovo: false,
            ...(blob ? { blob } : {}),
          };
        }),
      );
      audioParola = w.audioWordId ? (await leggiMedia(db, w.audioWordId))?.blob : undefined;
      audioSillaba = w.audioFirstSyllableId
        ? (await leggiMedia(db, w.audioFirstSyllableId))?.blob
        : undefined;
      video = w.videoId ? (await leggiMedia(db, w.videoId))?.blob : undefined;
    })();
  });

  function cambiaTesto(nuovo: string): void {
    testo = nuovo;
    // Il testo nuovo ha sillabe nuove: la proposta automatica riparte.
    sillabeManuali = false;
    impostaSillabe(sillaba(nuovo));
  }

  async function sceltaFoto(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    try {
      const immagine = await apriImmagine(file);
      foto?.immagine.close();
      foto = { immagine, ritaglio: ritaglioIniziale(immagine.width, immagine.height) };
      fotoErrore = false;
    } catch {
      fotoErrore = true;
    }
  }

  function verifica(): string[] {
    const e: string[] = [];
    if (!foto && !esistente) e.push(t.mancaFoto);
    if (!testo.trim()) e.push(t.mancaParola);
    if (!themeId) e.push(t.mancaTema);
    return e;
  }

  async function salva(): Promise<void> {
    errori = verifica();
    if (errori.length > 0) return;
    salvataggio = true;
    const nuovi: string[] = [];
    const salvaNuovo = async (
      kindMedia: 'image' | 'audio' | 'video',
      blob: Blob,
    ): Promise<string> => {
      const m = await salvaMedia(db, kindMedia, blob);
      nuovi.push(m.id);
      return m.id;
    };
    try {
      const imageId = foto
        ? await salvaNuovo('image', await esportaRitaglio(foto.immagine, foto.ritaglio))
        : (esistente?.imageId ?? '');
      const audioWordId =
        audioParolaNuovo && audioParola
          ? await salvaNuovo('audio', audioParola)
          : esistente?.audioWordId;
      const audioFirstSyllableId =
        audioSillabaNuovo && audioSillaba
          ? await salvaNuovo('audio', audioSillaba)
          : esistente?.audioFirstSyllableId;
      const videoId = videoNuovo && video ? await salvaNuovo('video', video) : esistente?.videoId;
      const audioSyllableIds: (string | null)[] = [];
      for (const [i, a] of altre.entries()) {
        audioSyllableIds.push(
          i === 0 ? null : a.nuovo && a.blob ? await salvaNuovo('audio', a.blob) : a.id,
        );
      }
      const dati = {
        text: testo.trim(),
        // Le sillabe sono stato reattivo (un Proxy): IndexedDB vuole una copia semplice.
        syllables: sillabeManuali ? $state.snapshot(sillabe) : sillaba(testo.trim()),
        themeId,
        imageId,
        kind,
        active,
        ...(audioWordId ? { audioWordId } : {}),
        ...(audioFirstSyllableId ? { audioFirstSyllableId } : {}),
        ...(videoId ? { videoId } : {}),
        audioSyllableIds,
      };
      if (esistente) await aggiornaParola(db, esistente.id, dati);
      else await aggiungiParola(db, dati);
      vai({ nome: 'caregiver', scheda: 'parole' });
    } catch (e) {
      await eliminaMediaNonUsati(db, nuovi);
      errori = [e instanceof Error ? e.message : String(e)];
    } finally {
      salvataggio = false;
    }
  }

  async function elimina(): Promise<void> {
    if (!esistente || !confirm(fmt(t.confermaElimina, { parola: esistente.text }))) return;
    await eliminaParola(db, esistente.id);
    vai({ nome: 'caregiver', scheda: 'parole' });
  }
</script>

<form
  class="editor"
  onsubmit={(e) => {
    e.preventDefault();
    void salva();
  }}
>
  <h1>{esistente ? t.modifica : t.nuova}</h1>

  <div class="colonne">
    <section class="colonna-foto">
      <span class="etichetta">{t.foto}</span>
      {#if foto}
        <FotoRitaglio
          immagine={foto.immagine}
          ritaglio={foto.ritaglio}
          oncambia={(r) => foto && (foto = { ...foto, ritaglio: r })}
        />
      {:else if esistente}
        <ImmagineMedia sorgente={esistente.imageId} alt={esistente.text} classe="foto-attuale" />
      {:else}
        <div class="foto-vuota"></div>
      {/if}
      {#if fotoErrore}<p class="avviso" role="alert">{t.fotoErrore}</p>{/if}
      <div class="riga pulsanti-foto">
        <button type="button" class="pulsante" onclick={() => inputFotocamera?.click()}>
          <Camera size={22} aria-hidden="true" />
          {t.scattaFoto}
        </button>
        <button type="button" class="pulsante" onclick={() => inputGalleria?.click()}>
          <ImageIcon size={22} aria-hidden="true" />
          {t.galleria}
        </button>
      </div>
      <input
        bind:this={inputFotocamera}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        data-testid="foto-fotocamera"
        onchange={sceltaFoto}
      />
      <input
        bind:this={inputGalleria}
        type="file"
        accept="image/*"
        hidden
        data-testid="foto-galleria"
        onchange={sceltaFoto}
      />
    </section>

    <section class="colonna-dati">
      <div class="riga due">
        <label>
          <span class="etichetta">{t.parola}</span>
          <input
            class="campo"
            value={testo}
            oninput={(e) => cambiaTesto(e.currentTarget.value)}
            autocomplete="off"
            autocapitalize="none"
          />
        </label>
        <label>
          <span class="etichetta">{t.tema}</span>
          <select class="campo" bind:value={themeId}>
            {#each temi as tema (tema.id)}<option value={tema.id}>{tema.name}</option>{/each}
          </select>
        </label>
      </div>

      <div class="riga due">
        <label>
          <span class="etichetta">{t.tipo}</span>
          <select class="campo" bind:value={kind}>
            {#each ['noun', 'verb', 'name'] as const as k (k)}<option value={k}>
                {t.tipi[k]}
              </option>{/each}
          </select>
        </label>
        <label class="spunta">
          <input type="checkbox" bind:checked={active} />
          {t.attiva}
        </label>
      </div>
      {#if kind === 'verb'}<p class="nota consiglio">{t.consiglioVerbo}</p>{/if}

      <div>
        <span class="etichetta">{t.sillabe} <span class="nota">{t.sillabeNota}</span></span>
        {#if testo.trim()}
          <EditorSillabe
            {testo}
            {sillabe}
            oncambia={(s) => {
              impostaSillabe(s);
              sillabeManuali = true;
            }}
          />
        {/if}
      </div>

      {#if kind === 'verb'}
        <div class="audio">
          <span class="etichetta">{t.video} <span class="nota">{t.videoNota}</span></span>
          <RegistraVideo
            {video}
            oncambia={(v) => {
              video = v;
              videoNuovo = true;
            }}
          />
        </div>
      {/if}

      <div class="audio">
        <span class="etichetta">{t.audio}</span>
        <RegistraAudio
          etichetta={t.parolaIntera}
          audio={audioParola}
          oncambia={(a) => {
            audioParola = a;
            audioParolaNuovo = true;
          }}
        />
        <RegistraAudio
          etichetta={fmt(t.sillabaIniziale, { sillaba: sillabe[0] ?? '' })}
          audio={audioSillaba}
          oncambia={(a) => {
            audioSillaba = a;
            audioSillabaNuovo = true;
          }}
        />
      </div>

      {#if altre.length > 1}
        <div class="audio" data-testid="altre-sillabe">
          <span class="etichetta">
            {t.altreSillabe} <span class="nota">{t.altreSillabeNota}</span>
          </span>
          {#if sillabePerse}<p class="nota consiglio">{t.sillabeCambiate}</p>{/if}
          {#each altre as a, i (`${i}-${a.sillaba}`)}
            {#if i > 0}
              <RegistraAudio
                etichetta={fmt(t.sillabaN, { n: i + 1, sillaba: a.sillaba })}
                audio={a.blob}
                oncambia={(blob) => {
                  altre[i] = { ...a, blob, nuovo: true };
                }}
              />
            {/if}
          {/each}
        </div>
      {/if}
    </section>
  </div>

  {#if errori.length > 0}
    <ul class="avviso" role="alert">
      {#each errori as e (e)}<li>{e}</li>{/each}
    </ul>
  {/if}

  <div class="riga azioni">
    {#if esistente}
      <button type="button" class="pulsante" onclick={elimina}>{t.elimina}</button>
    {/if}
    <span class="spazio"></span>
    <button
      type="button"
      class="pulsante"
      onclick={() => vai({ nome: 'caregiver', scheda: 'parole' })}
    >
      {t.annulla}
    </button>
    <button type="submit" class="pulsante primario" disabled={salvataggio}>{t.salva}</button>
  </div>
</form>

<style>
  .editor {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .colonne {
    display: grid;
    grid-template-columns: minmax(280px, 340px) 1fr;
    gap: 36px;
  }

  .colonna-foto,
  .colonna-dati {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .colonna-foto :global(.foto-attuale),
  .foto-vuota {
    border-radius: 16px;
    border: 2px solid var(--colore-traccia);
  }

  .foto-vuota {
    aspect-ratio: 1;
    background: var(--colore-sfondo);
  }

  .colonna-foto .pulsanti-foto {
    flex-direction: column;
    align-items: stretch;
  }

  .due > label {
    flex: 1;
    min-width: 220px;
  }

  .spunta {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    align-self: flex-end;
  }

  .spunta input {
    width: 28px;
    height: 28px;
  }

  .audio {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .consiglio {
    margin: -8px 0 0;
  }

  ul.avviso {
    margin: 0;
    padding-left: 36px;
  }

  .spazio {
    flex: 1;
  }

  @media (orientation: portrait) {
    .colonne {
      grid-template-columns: 1fr;
    }

    .colonna-foto {
      width: 100%;
      max-width: 420px;
      justify-self: center;
    }
  }

  /* Smartphone (A11Y-9, decisione L3): la foto non più alta che larga, e non tutto lo schermo. */
  @media (max-width: 599px) {
    .colonne {
      gap: 24px;
    }

    .colonna-foto {
      max-width: 260px;
    }

    .due > label {
      min-width: 0;
    }
  }
</style>
