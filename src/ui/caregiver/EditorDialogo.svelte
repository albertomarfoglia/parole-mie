<!--
  Crea o modifica un dialogo personale (EX-DIA, SCR-1, decisione I4): titolo, foto facoltativa
  della scena e da 2 a 4 battute, ognuna dell'altra persona o sua, con testo e voce del
  caregiver. Le battute si spostano con «su» e «giù»: niente trascinamento.
-->
<script lang="ts">
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import ImageIcon from '@lucide/svelte/icons/image';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { getDb } from '../../data/db';
  import {
    aggiornaDialogo,
    aggiungiDialogo,
    eliminaDialogo,
    leggiDialogo,
  } from '../../data/repository/dialoghi';
  import { eliminaMediaNonUsati, leggiMedia, salvaMedia } from '../../data/repository/media';
  import {
    BATTUTE_MASSIME,
    problemiDialogo,
    type ProblemaDialogo,
  } from '../../domain/esercizi/dialogo';
  import { ritaglioIniziale } from '../../domain/ritaglio';
  import { sposta } from '../../domain/sequenze';
  import type { Dialogue, DialogueLine } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { vai } from '../router.svelte';
  import { apriImmagine, esportaRitaglio } from './foto/immagine';
  import RegistraAudio from './RegistraAudio.svelte';

  interface Props {
    id?: string;
  }

  interface BattutaInModifica {
    /** Chiave stabile per l'elenco, anche quando le battute si spostano. */
    chiave: number;
    who: DialogueLine['who'];
    testo: string;
    audioId?: string;
    audio?: Blob;
    audioNuovo: boolean;
  }

  let { id }: Props = $props();
  const t = testi.caregiver.dialoghi;
  const db = getDb();

  let esistente = $state<Dialogue | undefined>(undefined);
  let nome = $state('');
  let imageId = $state<string | undefined>(undefined);
  let fotoNuova = $state<Blob | undefined>(undefined);
  let battute = $state<BattutaInModifica[]>([]);
  let errori = $state<string[]>([]);
  let salvataggio = $state(false);
  let inputFoto = $state<HTMLInputElement | undefined>(undefined);
  let prossimaChiave = 0;

  function nuovaBattuta(who: DialogueLine['who']): BattutaInModifica {
    return { chiave: prossimaChiave++, who, testo: '', audioNuovo: false };
  }

  $effect(() => {
    void (async () => {
      if (!id) {
        battute = [nuovaBattuta('altro'), nuovaBattuta('lei')];
        return;
      }
      const d = await leggiDialogo(db, id);
      if (!d) return vai({ nome: 'caregiver', scheda: 'dialoghi' });
      esistente = d;
      nome = d.title;
      imageId = d.imageId;
      battute = await Promise.all(
        d.lines.map(async (b): Promise<BattutaInModifica> => {
          const battuta: BattutaInModifica = {
            chiave: prossimaChiave++,
            who: b.who,
            testo: b.text,
            audioNuovo: false,
          };
          if (b.audioId) {
            battuta.audioId = b.audioId;
            const audio = (await leggiMedia(db, b.audioId))?.blob;
            if (audio) battuta.audio = audio;
          }
          return battuta;
        }),
      );
    })();
  });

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

  function messaggio(p: ProblemaDialogo): string {
    switch (p.tipo) {
      case 'titolo':
        return t.mancaNome;
      case 'battute':
        return t.battutePoche;
      case 'testo':
        return fmt(t.mancaTesto, { n: p.battuta });
      case 'nessunaSua':
        return t.nessunaSua;
    }
  }

  async function salva(): Promise<void> {
    errori = problemiDialogo({
      title: nome,
      lines: battute.map((b) => ({ who: b.who, text: b.testo })),
    }).map(messaggio);
    if (errori.length > 0) return;
    salvataggio = true;
    const nuovi: string[] = [];
    const salvaNuovo = async (kind: 'image' | 'audio', blob: Blob): Promise<string> => {
      const m = await salvaMedia(db, kind, blob);
      nuovi.push(m.id);
      return m.id;
    };
    try {
      const foto = fotoNuova ? await salvaNuovo('image', fotoNuova) : imageId;
      const lines: DialogueLine[] = [];
      for (const b of battute) {
        const audioId = b.audioNuovo && b.audio ? await salvaNuovo('audio', b.audio) : b.audioId;
        lines.push({ who: b.who, text: b.testo.trim(), ...(audioId ? { audioId } : {}) });
      }
      const dati = { title: nome.trim(), lines, ...(foto ? { imageId: foto } : {}) };
      if (esistente) await aggiornaDialogo(db, esistente.id, dati);
      else await aggiungiDialogo(db, dati);
      vai({ nome: 'caregiver', scheda: 'dialoghi' });
    } catch (e) {
      await eliminaMediaNonUsati(db, nuovi);
      errori = [e instanceof Error ? e.message : String(e)];
    } finally {
      salvataggio = false;
    }
  }

  async function elimina(): Promise<void> {
    if (!esistente || !confirm(fmt(t.confermaElimina, { nome: esistente.title }))) return;
    await eliminaDialogo(db, esistente.id);
    vai({ nome: 'caregiver', scheda: 'dialoghi' });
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
        data-testid="foto-dialogo"
        onchange={sceltaFoto}
      />
    </div>
    <div class="dati">
      <label>
        <span class="etichetta">{t.nome}</span>
        <input class="campo" bind:value={nome} autocomplete="off" />
      </label>
      <p class="nota">{t.fotoNota}</p>
    </div>
  </div>

  <ol class="battute">
    {#each battute as b, i (b.chiave)}
      <li class={['scheda', 'battuta', b.who]}>
        <div class="riga due">
          <label>
            <span class="etichetta">{fmt(t.battuta, { n: i + 1 })} · {t.chi}</span>
            <select class="campo" bind:value={b.who}>
              <option value="altro">{t.chiAltro}</option>
              <option value="lei">{t.chiLei}</option>
            </select>
          </label>
          <label class="testo">
            <span class="etichetta">{t.testo}</span>
            <input class="campo" bind:value={b.testo} autocomplete="off" />
          </label>
        </div>
        <RegistraAudio
          etichetta={`${t.voce} · ${fmt(t.battuta, { n: i + 1 })}`}
          audio={b.audio}
          oncambia={(a) => {
            b.audio = a;
            b.audioNuovo = true;
          }}
        />
        <div class="riga">
          <button
            type="button"
            class="pulsante"
            aria-label={`${t.su} (${fmt(t.battuta, { n: i + 1 })})`}
            disabled={i === 0}
            onclick={() => (battute = sposta(battute, i, -1))}
          >
            <ArrowUp size={22} aria-hidden="true" />
          </button>
          <button
            type="button"
            class="pulsante"
            aria-label={`${t.giu} (${fmt(t.battuta, { n: i + 1 })})`}
            disabled={i === battute.length - 1}
            onclick={() => (battute = sposta(battute, i, 1))}
          >
            <ArrowDown size={22} aria-hidden="true" />
          </button>
          <button
            type="button"
            class="pulsante"
            aria-label={`${t.togli} (${fmt(t.battuta, { n: i + 1 })})`}
            onclick={() => (battute = battute.filter((_b, j) => j !== i))}
          >
            <Trash2 size={22} aria-hidden="true" />
          </button>
        </div>
      </li>
    {/each}
  </ol>

  {#if battute.length < BATTUTE_MASSIME}
    <button
      type="button"
      class="pulsante aggiungi"
      onclick={() =>
        (battute = [...battute, nuovaBattuta(battute.at(-1)?.who === 'lei' ? 'altro' : 'lei')])}
    >
      <Plus size={22} aria-hidden="true" />
      {t.aggiungi}
    </button>
  {/if}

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
      onclick={() => vai({ nome: 'caregiver', scheda: 'dialoghi' })}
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
    gap: 10px;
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

  .battute {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .battuta {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px;
    border-left: 8px solid var(--colore-traccia);
  }

  .battuta.lei {
    border-left-color: var(--colore-primario);
  }

  .due > label {
    min-width: 220px;
  }

  .due > .testo {
    flex: 1;
  }

  .aggiungi {
    align-self: flex-start;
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
