<!--
  Crea o modifica una sequenza di «Metti in ordine» (COG-3): nome dell'attività e 3–5 passi in
  ordine, ognuno con foto (ritagliata al centro, quadrata), una o due parole e la voce del
  caregiver. I passi si spostano con «su» e «giù»: niente trascinamento.
-->
<script lang="ts">
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import ImageIcon from '@lucide/svelte/icons/image';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { getDb } from '../../data/db';
  import { eliminaMediaNonUsati, leggiMedia, salvaMedia } from '../../data/repository/media';
  import {
    aggiornaSequenza,
    aggiungiSequenza,
    eliminaSequenza,
    leggiSequenza,
  } from '../../data/repository/sequenze';
  import { PASSI_MASSIMI } from '../../domain/esercizi/ordine';
  import { ritaglioIniziale } from '../../domain/ritaglio';
  import { sposta, verificaSequenza, type ProblemaSequenza } from '../../domain/sequenze';
  import type { Sequence } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { vai } from '../router.svelte';
  import { apriImmagine, esportaRitaglio } from './foto/immagine';
  import RegistraAudio from './RegistraAudio.svelte';

  interface Props {
    id?: string;
  }

  interface PassoInModifica {
    /** Chiave stabile per l'elenco, anche quando i passi si spostano. */
    chiave: number;
    etichetta: string;
    imageId?: string;
    fotoNuova?: Blob;
    audioId?: string;
    audio?: Blob;
    audioNuovo: boolean;
  }

  let { id }: Props = $props();
  const t = testi.caregiver.sequenze;
  const db = getDb();

  let esistente = $state<Sequence | undefined>(undefined);
  let nome = $state('');
  let passi = $state<PassoInModifica[]>([]);
  let errori = $state<string[]>([]);
  let salvataggio = $state(false);
  let prossimaChiave = 0;
  const input: Record<number, HTMLInputElement | undefined> = $state({});

  function nuovoPasso(): PassoInModifica {
    return { chiave: prossimaChiave++, etichetta: '', audioNuovo: false };
  }

  $effect(() => {
    void (async () => {
      if (!id) {
        passi = [nuovoPasso(), nuovoPasso(), nuovoPasso()];
        return;
      }
      const s = await leggiSequenza(db, id);
      if (!s) return vai({ nome: 'caregiver', scheda: 'sequenze' });
      esistente = s;
      nome = s.title;
      passi = await Promise.all(
        s.steps.map(async (p): Promise<PassoInModifica> => {
          const passo: PassoInModifica = {
            chiave: prossimaChiave++,
            etichetta: p.label,
            imageId: p.imageId,
            audioNuovo: false,
          };
          if (p.audioId) {
            passo.audioId = p.audioId;
            const audio = (await leggiMedia(db, p.audioId))?.blob;
            if (audio) passo.audio = audio;
          }
          return passo;
        }),
      );
    })();
  });

  async function sceltaFoto(i: number, e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    const passo = passi[i];
    if (!file || !passo) return;
    try {
      const immagine = await apriImmagine(file);
      passo.fotoNuova = await esportaRitaglio(
        immagine,
        ritaglioIniziale(immagine.width, immagine.height),
      );
      immagine.close();
    } catch {
      errori = [t.fotoErrore];
    }
  }

  function messaggio(p: ProblemaSequenza): string {
    switch (p.tipo) {
      case 'nome':
        return t.mancaNome;
      case 'passi':
        return t.passiPochi;
      case 'foto':
        return fmt(t.mancaFotoPasso, { n: p.passo });
      case 'etichetta':
        return fmt(t.mancaEtichettaPasso, { n: p.passo });
      case 'lunga':
        return fmt(t.etichettaLunga, { n: p.passo });
    }
  }

  async function salva(): Promise<void> {
    errori = verificaSequenza(
      nome,
      passi.map((p) => ({ conFoto: Boolean(p.fotoNuova ?? p.imageId), etichetta: p.etichetta })),
    ).map(messaggio);
    if (errori.length > 0) return;
    salvataggio = true;
    const nuovi: string[] = [];
    const salvaNuovo = async (kind: 'image' | 'audio', blob: Blob): Promise<string> => {
      const m = await salvaMedia(db, kind, blob);
      nuovi.push(m.id);
      return m.id;
    };
    try {
      const steps: Sequence['steps'] = [];
      for (const p of passi) {
        const imageId = p.fotoNuova ? await salvaNuovo('image', p.fotoNuova) : (p.imageId ?? '');
        const audioId = p.audioNuovo && p.audio ? await salvaNuovo('audio', p.audio) : p.audioId;
        steps.push({ imageId, label: p.etichetta.trim(), ...(audioId ? { audioId } : {}) });
      }
      const dati = { title: nome.trim(), steps };
      if (esistente) await aggiornaSequenza(db, esistente.id, dati);
      else await aggiungiSequenza(db, dati);
      vai({ nome: 'caregiver', scheda: 'sequenze' });
    } catch (e) {
      await eliminaMediaNonUsati(db, nuovi);
      errori = [e instanceof Error ? e.message : String(e)];
    } finally {
      salvataggio = false;
    }
  }

  async function elimina(): Promise<void> {
    if (!esistente || !confirm(fmt(t.confermaElimina, { nome: esistente.title }))) return;
    await eliminaSequenza(db, esistente.id);
    vai({ nome: 'caregiver', scheda: 'sequenze' });
  }
</script>

<form
  class="editor"
  onsubmit={(e) => {
    e.preventDefault();
    void salva();
  }}
>
  <h1>{esistente ? t.modificaTitolo : t.nuovaTitolo}</h1>

  <label>
    <span class="etichetta">{t.nome}</span>
    <input class="campo" bind:value={nome} autocomplete="off" />
  </label>
  <p class="nota">{t.fotoNota}</p>

  <ol class="passi">
    {#each passi as passo, i (passo.chiave)}
      <li class="scheda passo">
        <div class="foto">
          {#if passo.fotoNuova ?? passo.imageId}
            <ImmagineMedia sorgente={passo.fotoNuova ?? passo.imageId} alt="" classe="miniatura" />
          {:else}
            <div class="foto-vuota"></div>
          {/if}
          <button type="button" class="pulsante" onclick={() => input[passo.chiave]?.click()}>
            <ImageIcon size={22} aria-hidden="true" />
            {passo.fotoNuova || passo.imageId ? t.cambiaFoto : t.foto}
          </button>
          <input
            bind:this={input[passo.chiave]}
            type="file"
            accept="image/*"
            hidden
            data-testid={`foto-passo-${i + 1}`}
            onchange={(e) => sceltaFoto(i, e)}
          />
        </div>
        <div class="dati">
          <label>
            <span class="etichetta">{fmt(t.passo, { n: i + 1 })} · {t.etichetta}</span>
            <input class="campo" bind:value={passo.etichetta} autocomplete="off" />
          </label>
          <RegistraAudio
            etichetta={t.voce}
            audio={passo.audio}
            oncambia={(a) => {
              passo.audio = a;
              passo.audioNuovo = true;
            }}
          />
          <div class="riga">
            <button
              type="button"
              class="pulsante"
              aria-label={`${t.su} (${fmt(t.passo, { n: i + 1 })})`}
              disabled={i === 0}
              onclick={() => (passi = sposta(passi, i, -1))}
            >
              <ArrowUp size={22} aria-hidden="true" />
            </button>
            <button
              type="button"
              class="pulsante"
              aria-label={`${t.giu} (${fmt(t.passo, { n: i + 1 })})`}
              disabled={i === passi.length - 1}
              onclick={() => (passi = sposta(passi, i, 1))}
            >
              <ArrowDown size={22} aria-hidden="true" />
            </button>
            <button
              type="button"
              class="pulsante"
              aria-label={`${t.togli} (${fmt(t.passo, { n: i + 1 })})`}
              onclick={() => (passi = passi.filter((_p, j) => j !== i))}
            >
              <Trash2 size={22} aria-hidden="true" />
            </button>
          </div>
        </div>
      </li>
    {/each}
  </ol>

  {#if passi.length < PASSI_MASSIMI}
    <button
      type="button"
      class="pulsante aggiungi"
      onclick={() => (passi = [...passi, nuovoPasso()])}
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
      onclick={() => vai({ nome: 'caregiver', scheda: 'sequenze' })}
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

  .passi {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .passo {
    display: grid;
    grid-template-columns: 180px 1fr;
    gap: 24px;
    padding: 16px;
  }

  .foto {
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

  .dati {
    display: flex;
    flex-direction: column;
    gap: 12px;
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

  .nota {
    margin: 0;
    font-size: 16px;
  }

  @media (orientation: portrait) {
    .passo {
      grid-template-columns: 140px 1fr;
    }
  }
</style>
