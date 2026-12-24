<!--
  Aggiungi o modifica una frase di «Chi fa cosa» (EX-FRA, decisione I3): azione, chi e cosa
  scelti tra le parole, testo coniugato e la voce del caregiver che legge la frase intera.
  Le foto sbagliate («Non lo fa», «Non c'entra») le sceglie il caregiver, da 1 a 2 per parte,
  perché la scelta non sia ambigua: il cane non lava la maglietta.
-->
<script lang="ts">
  import { getDb } from '../../data/db';
  import {
    aggiornaFrase,
    aggiungiFrase,
    eliminaFrase,
    leggiFrase,
  } from '../../data/repository/frasi';
  import { eliminaMediaNonUsati, leggiMedia, salvaMedia } from '../../data/repository/media';
  import { tutteLeParole } from '../../data/repository/parole';
  import { ALTERNATIVE_MASSIME, puoiFareFrase } from '../../domain/esercizi/frase';
  import type { Sentence, Word } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';
  import { vai } from '../router.svelte';
  import RegistraAudio from './RegistraAudio.svelte';

  interface Props {
    id?: string;
  }

  let { id }: Props = $props();
  const t = testi.caregiver.frasi;
  const db = getDb();

  let parole = $state<Word[]>([]);
  let esistente = $state<Sentence | undefined>(undefined);
  let verbId = $state('');
  let agentId = $state('');
  let objectId = $state('');
  let testo = $state('');
  /** Foto sbagliate: «` `» = nessuna scelta. */
  let sbagliateChi = $state<string[]>(Array.from({ length: ALTERNATIVE_MASSIME }, () => ''));
  let sbagliateCosa = $state<string[]>(Array.from({ length: ALTERNATIVE_MASSIME }, () => ''));
  let audio = $state<Blob | undefined>(undefined);
  let audioNuovo = false;
  let errori = $state<string[]>([]);
  let salvataggio = $state(false);

  const perTesto = (a: Word, b: Word) => a.text.localeCompare(b.text, 'it');
  const verbi = $derived(parole.filter((w) => w.kind === 'verb').sort(perTesto));
  const persone = $derived(parole.filter((w) => w.kind === 'name').sort(perTesto));
  const cose = $derived(parole.filter((w) => w.kind === 'noun').sort(perTesto));
  const perId = $derived(new Map(parole.map((w) => [w.id, w])));
  const completa = $derived(Boolean(verbId && agentId && objectId));
  /** Le foto sbagliate si scelgono tra tutte le parole con foto, tranne quelle della frase. */
  const candidate = $derived(
    parole.filter((w) => w.imageId && ![verbId, agentId, objectId].includes(w.id)).sort(perTesto),
  );
  const scelte = (l: readonly string[]) => [...new Set(l.filter(Boolean))];
  const senzaAlternative = $derived(
    completa &&
      scelte(sbagliateChi).length > 0 &&
      scelte(sbagliateCosa).length > 0 &&
      !puoiFareFrase(
        {
          id: '',
          verbId,
          agentId,
          objectId,
          agentFoilIds: scelte(sbagliateChi),
          objectFoilIds: scelte(sbagliateCosa),
        },
        parole.filter((w) => w.active),
      ),
  );
  const mancanoParole = $derived(
    parole.length > 0 && (verbi.length === 0 || persone.length === 0 || cose.length === 0),
  );

  $effect(() => {
    void (async () => {
      parole = await tutteLeParole(db);
      if (!id) return;
      const f = await leggiFrase(db, id);
      if (!f) return vai({ nome: 'caregiver', scheda: 'frasi' });
      esistente = f;
      verbId = f.verbId;
      agentId = f.agentId;
      objectId = f.objectId;
      testo = f.text;
      const riempi = (ids: string[] | undefined) =>
        Array.from({ length: ALTERNATIVE_MASSIME }, (_x, i) => ids?.[i] ?? '');
      sbagliateChi = riempi(f.agentFoilIds);
      sbagliateCosa = riempi(f.objectFoilIds);
      audio = f.audioId ? (await leggiMedia(db, f.audioId))?.blob : undefined;
    })();
  });

  function verifica(): string[] {
    const e: string[] = [];
    if (!verbId) e.push(t.mancaAzione);
    if (!agentId) e.push(t.mancaChi);
    if (!objectId) e.push(t.mancaCosa);
    if (!testo.trim()) e.push(t.mancaTesto);
    const valide = (l: readonly string[], giusta: string) =>
      scelte(l).filter((x) => x !== giusta && x !== verbId);
    if (valide(sbagliateChi, agentId).length === 0) e.push(t.mancaNonLoFa);
    if (valide(sbagliateCosa, objectId).length === 0) e.push(t.mancaNonCentra);
    return e;
  }

  async function salva(): Promise<void> {
    errori = verifica();
    if (errori.length > 0) return;
    salvataggio = true;
    let nuovo: string | undefined;
    try {
      if (audioNuovo && audio) nuovo = (await salvaMedia(db, 'audio', audio)).id;
      const audioId = nuovo ?? esistente?.audioId;
      const dati = {
        verbId,
        agentId,
        objectId,
        text: testo.trim(),
        ...(audioId ? { audioId } : {}),
        agentFoilIds: scelte(sbagliateChi).filter((x) => x !== agentId && x !== verbId),
        objectFoilIds: scelte(sbagliateCosa).filter((x) => x !== objectId && x !== verbId),
      };
      if (esistente) await aggiornaFrase(db, esistente.id, dati);
      else await aggiungiFrase(db, dati);
      vai({ nome: 'caregiver', scheda: 'frasi' });
    } catch (e) {
      await eliminaMediaNonUsati(db, [nuovo]);
      errori = [e instanceof Error ? e.message : String(e)];
    } finally {
      salvataggio = false;
    }
  }

  async function elimina(): Promise<void> {
    if (!esistente || !confirm(fmt(t.confermaElimina, { frase: esistente.text }))) return;
    await eliminaFrase(db, esistente.id);
    vai({ nome: 'caregiver', scheda: 'frasi' });
  }
</script>

{#snippet sbagliate(titolo: string, nota: string, elenco: string[], giusta: string)}
  <fieldset class="sbagliate">
    <legend class="etichetta">{titolo}</legend>
    <p class="nota">{nota}</p>
    <div class="riga">
      {#each elenco as valore, i (i)}
        <label class="scelta piccola">
          <span class="foto-scelta">
            <ImmagineMedia sorgente={perId.get(valore)?.imageId} alt="" classe="miniatura" />
          </span>
          <select
            class="campo"
            aria-label={`${titolo} ${i + 1}`}
            value={valore}
            onchange={(e) => (elenco[i] = e.currentTarget.value)}
          >
            <option value="">{i === 0 ? t.scegli : t.nessuna2}</option>
            {#each candidate.filter((w) => w.id !== giusta) as w (w.id)}
              <option value={w.id}>{w.text}</option>
            {/each}
          </select>
        </label>
      {/each}
    </div>
  </fieldset>
{/snippet}

{#snippet scelta(etichetta: string, elenco: Word[], valore: string, cambia: (v: string) => void)}
  <label class="scelta">
    <span class="etichetta">{etichetta}</span>
    <span class="foto-scelta">
      <ImmagineMedia sorgente={perId.get(valore)?.imageId} alt="" classe="miniatura" />
    </span>
    <select class="campo" value={valore} onchange={(e) => cambia(e.currentTarget.value)}>
      <option value="" disabled>{t.scegli}</option>
      {#each elenco as w (w.id)}<option value={w.id}>{w.text}</option>{/each}
    </select>
  </label>
{/snippet}

<form
  class="editor"
  onsubmit={(e) => {
    e.preventDefault();
    void salva();
  }}
>
  <h1>{esistente ? t.modificaTitolo : t.nuovaTitolo}</h1>
  {#if mancanoParole}<p class="nota">{t.servono}</p>{/if}

  <div class="tre">
    {@render scelta(t.chi, persone, agentId, (v) => (agentId = v))}
    {@render scelta(t.azione, verbi, verbId, (v) => (verbId = v))}
    {@render scelta(t.cosa, cose, objectId, (v) => (objectId = v))}
  </div>
  <div class="due">
    {@render sbagliate(t.nonLoFa, t.nonLoFaNota, sbagliateChi, agentId)}
    {@render sbagliate(t.nonCentra, t.nonCentraNota, sbagliateCosa, objectId)}
  </div>
  {#if senzaAlternative}<p class="nota" role="status">{t.senzaAlternative}</p>{/if}

  <label>
    <span class="etichetta">{t.testo} <span class="nota">{t.testoNota}</span></span>
    <input class="campo" bind:value={testo} autocomplete="off" />
  </label>

  <RegistraAudio
    etichetta={t.voce}
    {audio}
    oncambia={(a) => {
      audio = a;
      audioNuovo = true;
    }}
  />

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
      onclick={() => vai({ nome: 'caregiver', scheda: 'frasi' })}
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

  .tre {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 24px;
  }

  .scelta {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .due {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
  }

  .sbagliate {
    margin: 0;
    padding: 16px;
    border: 2px dashed var(--colore-traccia);
    border-radius: 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }

  .sbagliate legend {
    float: left;
    padding: 0;
  }

  .sbagliate .riga {
    gap: 16px;
    align-items: flex-start;
  }

  .piccola {
    flex: 1;
    min-width: 0;
  }

  .piccola .foto-scelta :global(.miniatura) {
    max-width: 96px;
  }

  .foto-scelta :global(.miniatura) {
    max-width: 200px;
    border-radius: 12px;
    border: 2px solid var(--colore-traccia);
  }

  ul.avviso {
    margin: 0;
    padding-left: 36px;
  }

  .spazio {
    flex: 1;
  }

  @media (orientation: portrait) {
    .foto-scelta :global(.miniatura) {
      max-width: 160px;
    }

    .due {
      grid-template-columns: 1fr;
    }
  }
</style>
