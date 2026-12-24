<!--
  Crea o modifica un impegno dell'agenda (COG-4, decisione I8): che cosa, ora, foto
  facoltativa, voce del caregiver, e un giorno solo oppure alcuni giorni ogni settimana.
-->
<script lang="ts">
  import ImageIcon from '@lucide/svelte/icons/image';
  import { getDb } from '../../data/db';
  import {
    aggiornaImpegno,
    aggiungiImpegno,
    eliminaImpegno,
    leggiImpegno,
  } from '../../data/repository/agenda';
  import { eliminaMediaNonUsati, leggiMedia, salvaMedia } from '../../data/repository/media';
  import { problemiImpegno, type ProblemaImpegno } from '../../domain/agenda';
  import { ritaglioIniziale } from '../../domain/ritaglio';
  import { giornoLocale } from '../../domain/tempo';
  import type { AgendaItem } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { vai } from '../router.svelte';
  import { apriImmagine, esportaRitaglio } from './foto/immagine';
  import RegistraAudio from './RegistraAudio.svelte';

  interface Props {
    id?: string;
  }

  let { id }: Props = $props();
  const t = testi.caregiver.agenda;
  const db = getDb();

  let esistente = $state<AgendaItem | undefined>(undefined);
  let etichetta = $state('');
  let ora = $state('');
  let ripetuto = $state(true);
  let giorno = $state(giornoLocale(Date.now()));
  let giorni = $state<number[]>([]);
  let imageId = $state<string | undefined>(undefined);
  let fotoNuova = $state<Blob | undefined>(undefined);
  let audioId = $state<string | undefined>(undefined);
  let audio = $state<Blob | undefined>(undefined);
  let audioNuovo = $state(false);
  let errori = $state<string[]>([]);
  let salvataggio = $state(false);
  let inputFoto = $state<HTMLInputElement | undefined>(undefined);

  $effect(() => {
    void (async () => {
      if (!id) return;
      const i = await leggiImpegno(db, id);
      if (!i) return vai({ nome: 'caregiver', scheda: 'agenda' });
      esistente = i;
      etichetta = i.label;
      ora = i.time;
      ripetuto = i.date === undefined;
      if (i.date) giorno = i.date;
      giorni = [...(i.weekdays ?? [])];
      imageId = i.imageId;
      audioId = i.audioId;
      if (i.audioId) audio = (await leggiMedia(db, i.audioId))?.blob;
    })();
  });

  function cambiaGiorno(g: number, acceso: boolean): void {
    giorni = acceso ? [...new Set([...giorni, g])].sort() : giorni.filter((x) => x !== g);
  }

  async function sceltaFoto(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    try {
      const immagine = await apriImmagine(file);
      fotoNuova = await esportaRitaglio(
        immagine,
        ritaglioIniziale(immagine.width, immagine.height),
      );
      immagine.close();
    } catch {
      errori = [t.fotoErrore];
    }
  }

  function togliFoto(): void {
    fotoNuova = undefined;
    imageId = undefined;
  }

  const MESSAGGI: Record<ProblemaImpegno, string> = {
    etichetta: t.mancaEtichetta,
    ora: t.mancaOra,
    giorno: t.mancaGiorno,
    giorni: t.mancaGiorni,
  };

  async function salva(): Promise<void> {
    const quando = ripetuto ? { weekdays: [...giorni] } : { date: giorno };
    errori = problemiImpegno({ label: etichetta, time: ora, ...quando }, ripetuto).map(
      (p) => MESSAGGI[p],
    );
    if (errori.length > 0) return;
    salvataggio = true;
    const nuovi: string[] = [];
    try {
      let foto = imageId;
      if (fotoNuova) {
        foto = (await salvaMedia(db, 'image', fotoNuova)).id;
        nuovi.push(foto);
      }
      let voce = audioId;
      if (audioNuovo) {
        voce = audio ? (await salvaMedia(db, 'audio', audio)).id : undefined;
        if (voce) nuovi.push(voce);
      }
      const dati = {
        label: etichetta.trim(),
        time: ora,
        ...quando,
        ...(foto ? { imageId: foto } : {}),
        ...(voce ? { audioId: voce } : {}),
      };
      if (esistente) await aggiornaImpegno(db, esistente.id, dati);
      else await aggiungiImpegno(db, dati);
      vai({ nome: 'caregiver', scheda: 'agenda' });
    } catch (e) {
      await eliminaMediaNonUsati(db, nuovi);
      errori = [e instanceof Error ? e.message : String(e)];
    } finally {
      salvataggio = false;
    }
  }

  async function elimina(): Promise<void> {
    if (!esistente || !confirm(fmt(t.confermaElimina, { nome: esistente.label }))) return;
    await eliminaImpegno(db, esistente.id);
    vai({ nome: 'caregiver', scheda: 'agenda' });
  }
</script>

<form
  class="editor"
  onsubmit={(e) => {
    e.preventDefault();
    void salva();
  }}
>
  <h1>{esistente ? t.modificaTitolo : t.nuovoTitolo}</h1>

  <div class="testa">
    <div class="foto">
      <span class="etichetta">{t.foto}</span>
      {#if fotoNuova ?? imageId}
        <ImmagineMedia sorgente={fotoNuova ?? imageId} alt="" classe="miniatura" />
      {:else}
        <div class="foto-vuota"></div>
      {/if}
      <button type="button" class="pulsante" onclick={() => inputFoto?.click()}>
        <ImageIcon size={22} aria-hidden="true" />
        {fotoNuova || imageId ? t.cambiaFoto : t.scegliFoto}
      </button>
      {#if fotoNuova || imageId}
        <button type="button" class="pulsante" onclick={togliFoto}>{t.togliFoto}</button>
      {/if}
      <input
        bind:this={inputFoto}
        type="file"
        accept="image/*"
        hidden
        data-testid="foto-impegno"
        onchange={sceltaFoto}
      />
    </div>
    <div class="dati">
      <label>
        <span class="etichetta">{t.etichetta}</span>
        <input class="campo" bind:value={etichetta} autocomplete="off" />
      </label>
      <label>
        <span class="etichetta">{t.ora}</span>
        <input class="campo ora" type="time" bind:value={ora} />
      </label>
      <RegistraAudio
        etichetta={t.voce}
        {audio}
        oncambia={(a) => {
          audio = a;
          audioNuovo = true;
        }}
      />
    </div>
  </div>

  <fieldset class="scheda quando">
    <legend class="etichetta">{t.quando}</legend>
    <div class="riga">
      <label class="scelta">
        <input type="radio" name="quando" value={true} bind:group={ripetuto} />
        {t.ogniSettimana}
      </label>
      <label class="scelta">
        <input type="radio" name="quando" value={false} bind:group={ripetuto} />
        {t.unGiorno}
      </label>
    </div>
    {#if ripetuto}
      <div class="riga giorni">
        {#each t.giorni as nome, i (nome)}
          <label class="scelta">
            <input
              type="checkbox"
              checked={giorni.includes(i + 1)}
              onchange={(e) => cambiaGiorno(i + 1, e.currentTarget.checked)}
            />
            {nome}
          </label>
        {/each}
      </div>
    {:else}
      <label>
        <span class="etichetta">{t.giorno}</span>
        <input class="campo" type="date" bind:value={giorno} />
      </label>
    {/if}
  </fieldset>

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
      onclick={() => vai({ nome: 'caregiver', scheda: 'agenda' })}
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
    gap: 20px;
  }

  .testa {
    display: grid;
    grid-template-columns: 200px 1fr;
    gap: 24px;
  }

  .foto,
  .dati {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .foto :global(.miniatura),
  .foto-vuota {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 12px;
    border: 2px solid var(--colore-traccia);
  }

  .foto-vuota {
    background: var(--colore-sfondo);
  }

  .ora {
    max-width: 200px;
  }

  .quando {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px;
    border: none;
  }

  /* La legenda resta dentro il riquadro, come le altre etichette. */
  .quando legend {
    float: left;
    padding: 0;
  }

  .scelta {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 48px;
    font-size: 20px;
  }

  .scelta input {
    width: 24px;
    height: 24px;
  }

  .giorni {
    flex-wrap: wrap;
    gap: 16px;
  }

  ul.avviso {
    margin: 0;
    padding-left: 36px;
  }

  .spazio {
    flex: 1;
  }

  @media (orientation: portrait) {
    .testa {
      grid-template-columns: 160px 1fr;
    }
  }
</style>
