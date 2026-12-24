<!--
  Taratura del riconoscimento (ASR-4, decisione J5): per 20 parole con la foto la paziente
  prova a dirle, l'app mostra che cosa ha sentito e il caregiver conferma. Alla fine: accordo
  con la soglia attuale e soglia suggerita. I campioni non si salvano.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import type { Ascolto, Riconoscitore } from '../../asr/riconoscitore';
  import { getDb } from '../../data/db';
  import { paroleAttive } from '../../data/repository/parole';
  import {
    accordo,
    confidenzaAttesa,
    PAROLE_TARATURA,
    suggerisciSoglia,
    type CampioneTaratura,
    type RisultatoAsr,
  } from '../../domain/asr';
  import { mescola } from '../../domain/casuale';
  import type { Word } from '../../domain/types';
  import { fmt, testi } from '../../i18n/it';
  import ImmagineMedia from '../components/ImmagineMedia.svelte';

  interface Props {
    soglia: number;
    onusa: (soglia: number) => void;
    onchiudi: () => void;
    /** Per i test; di solito Vosk. */
    riconoscitore?: Riconoscitore | undefined;
  }

  let { soglia, onusa, onchiudi, riconoscitore = undefined }: Props = $props();
  const t = testi.caregiver.impostazioni.taratura;

  let parole = $state<Word[] | undefined>(undefined);
  let indice = $state(0);
  let campioni = $state<CampioneTaratura[]>([]);
  let sentito = $state<RisultatoAsr | undefined>(undefined);
  let ascolto: Ascolto | undefined;
  let pronto = $state(false);
  let nonParte = $state(false);
  let chiuso = false;

  const parola = $derived(parole?.[indice]);
  const finita = $derived(parole !== undefined && indice >= parole.length);
  const confidenza = $derived(
    sentito && parola ? confidenzaAttesa(sentito, parola.text) : undefined,
  );
  const suggerita = $derived(finita ? suggerisciSoglia(campioni) : undefined);
  const virgola = (n: number): string => n.toFixed(2).replace('.', ',');
  const percento = (n: number): number => Math.round(n * 100);

  async function riconoscitoreDaUsare(): Promise<Riconoscitore> {
    if (riconoscitore) return riconoscitore;
    const vosk = await import('../../asr/vosk');
    return vosk.riconoscitoreVosk;
  }

  async function ascolta(p: Word): Promise<void> {
    ascolto?.ferma();
    ascolto = undefined;
    sentito = undefined;
    try {
      const r = await riconoscitoreDaUsare();
      const a = await r.ascolta(p.text, (risultato) => {
        if (parola?.id === p.id) sentito = risultato;
      });
      if (chiuso || parola?.id !== p.id) a.ferma();
      else ascolto = a;
      pronto = true;
    } catch {
      nonParte = true;
      pronto = true;
    }
  }

  function conferma(detta: boolean): void {
    if (!parola || !parole) return;
    campioni = [...campioni, { ...(confidenza === undefined ? {} : { confidenza }), detta }];
    indice++;
    const prossima = parole[indice];
    if (prossima) void ascolta(prossima);
    else {
      ascolto?.ferma();
      ascolto = undefined;
    }
  }

  onMount(() => {
    void (async () => {
      const tutte = (await paroleAttive(getDb())).filter((w) => w.imageId);
      parole = mescola(tutte).slice(0, PAROLE_TARATURA);
      const prima = parole[0];
      if (parole.length >= 2 && prima) void ascolta(prima);
    })();
    return () => {
      chiuso = true;
      ascolto?.ferma();
    };
  });
</script>

<section class="taratura" data-testid="taratura" aria-label={t.titolo}>
  {#if parole && parole.length < 2}
    <p class="avviso" role="status">{t.poche}</p>
    <button type="button" class="pulsante" onclick={onchiudi}>{t.chiudi}</button>
  {:else if finita}
    <h3>{t.fine}</h3>
    <p role="status">
      {fmt(t.accordo, { soglia: virgola(soglia), p: percento(accordo(campioni, soglia)) })}
    </p>
    {#if suggerita}
      <p data-testid="soglia-suggerita">
        {fmt(t.suggerita, { soglia: virgola(suggerita.soglia), p: percento(suggerita.accordo) })}
      </p>
      <div class="riga">
        <button type="button" class="pulsante primario" onclick={() => onusa(suggerita.soglia)}>
          {fmt(t.usa, { soglia: virgola(suggerita.soglia) })}
        </button>
        <button type="button" class="pulsante" onclick={onchiudi}>{t.chiudi}</button>
      </div>
    {/if}
  {:else if parola && parole}
    <p class="nota">{fmt(t.parola, { n: indice + 1, totale: parole.length })}</p>
    <div class="parola">
      <div class="foto"><ImmagineMedia sorgente={parola.imageId} alt={parola.text} /></div>
      <strong lang="it">{parola.text}</strong>
    </div>
    <p class="nota" role="status" data-testid="sentito">
      {#if !pronto}
        {t.caricamento}
      {:else if nonParte}
        {t.nonParte}
      {:else if confidenza !== undefined && sentito}
        {fmt(t.sentito, { testo: sentito.text, p: percento(confidenza) })}
      {:else if sentito}
        {t.sentitoAltro}
      {:else}
        {t.niente}
      {/if}
    </p>
    <div class="riga">
      <button type="button" class="pulsante primario" onclick={() => conferma(true)}>
        {t.detta}
      </button>
      <button type="button" class="pulsante" onclick={() => conferma(false)}>{t.nonDetta}</button>
      <button type="button" class="pulsante" onclick={onchiudi}>{t.ferma}</button>
    </div>
  {/if}
</section>

<style>
  .taratura {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 20px;
    border-radius: var(--misura-raggio-piccolo);
    background: var(--colore-ascolto-tinta);
  }

  .parola {
    display: flex;
    align-items: center;
    gap: 24px;
  }

  .parola strong {
    font-size: var(--misura-testo-parola);
  }

  .foto {
    width: 160px;
    height: 160px;
    flex: none;
    background: var(--colore-superficie);
    border-radius: var(--misura-raggio-piccolo);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .foto :global(img) {
    max-width: 100%;
    max-height: 100%;
  }

  h3 {
    margin: 0;
  }
</style>
