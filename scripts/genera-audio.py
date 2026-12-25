#!/usr/bin/env python3
"""
Genera gli audio sintetici dell'app con Piper:
- le etichette parlate dei pulsanti (A11Y-1) in public/audio/ui/<chiave>.opus;
- parola e sillaba iniziale delle parole di prova in src/demo/audio/<chiave>-parola|sillaba.opus;
- le altre sillabe delle parole di prova, una volta sola ciascuna, in src/demo/audio/sil-<sillaba>.opus
  (per «Ritmo e melodia» e «Componi», decisione J7);
- i passi delle sequenze di prova in src/demo/audio/seq-<sequenza>-<n>.opus;
- le frasi e le battute dei dialoghi di prova in src/demo/audio/frase-<chiave>.opus e
  src/demo/audio/dia-<dialogo>-<n>.opus.

Si usa solo in fase di sviluppo: l'app non fa sintesi vocale e non scarica nulla.
Voce: Piper `it_IT-paola-medium` (dati CC0; modello di base addestrato su Hi-Fi TTS,
CC BY 4.0), a velocità lenta (length_scale 1.6). Vedi README.

Requisiti, in un ambiente Python a parte:
    pip install piper-tts==1.9.2 soundfile==0.14.0 numpy
e il modello della voce (file .onnx e .onnx.json) da
    https://huggingface.co/rhasspy/piper-voices/tree/main/it/it_IT/paola/medium

Uso:
    python scripts/genera-audio.py --voce /percorso/it_IT-paola-medium.onnx
oppure, dalla radice del progetto, con PIPER_PYTHON e PIPER_VOCE impostati:
    npm run audio:genera
"""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
try:
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:  # piper-tts < 1.9
    from piper import PiperVoice, SynthesisConfig

RADICE = Path(__file__).resolve().parent.parent
USCITA_ETICHETTE = RADICE / "public" / "audio" / "ui"
USCITA_DEMO = RADICE / "src" / "demo" / "audio"
LENTEZZA = 1.6
# Opus accetta solo 8, 12, 16, 24 o 48 kHz: la voce è a 22,05 kHz.
FREQUENZA_OPUS = 24000
SILENZIO_FINALE_S = 0.15


def leggi(modulo: str, espressione: str) -> dict[str, str]:
    """Valuta `espressione` (con `m` = il modulo TypeScript) e restituisce il JSON risultante."""
    codice = (
        f"import('{modulo}')"
        f".then(m => process.stdout.write(JSON.stringify({espressione})))"
    )
    uscita = subprocess.run(
        ["node", "--experimental-strip-types", "--no-warnings", "-e", codice],
        cwd=RADICE,
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(uscita.stdout)


def testi_demo() -> dict[str, str]:
    espressione = (
        "Object.fromEntries(m.PAROLE_DEMO.flatMap(p => "
        "[[p.chiave + '-parola', p.testo], [p.chiave + '-sillaba', p.sillabe[0]]]))"
    )
    testi = leggi("./src/demo/parole.ts", espressione)
    # Le sillabe dopo la prima, un file per sillaba (EX-RIT, SYL-2, decisione J7).
    testi.update(leggi(
        "./src/demo/parole.ts",
        "Object.fromEntries(m.PAROLE_DEMO.flatMap(p => p.sillabe.slice(1).map(s => "
        "[m.chiaveAudioSillaba(s), s.toLowerCase()])))",
    ))
    # Passi delle sequenze di prova di «Metti in ordine» (COG-ORD).
    testi.update(leggi(
        "./src/demo/sequenze.ts",
        "Object.fromEntries(m.SEQUENZE_DEMO.flatMap(s => s.passi.map((p, i) => "
        "[m.chiaveAudioPasso(s.chiave, i), p.etichetta])))",
    ))
    # Frasi di «Chi fa cosa» e battute dei dialoghi di prova (EX-FRA, EX-DIA).
    testi.update(leggi(
        "./src/demo/frasi.ts",
        "Object.fromEntries([...m.FRASI_DEMO.map(f => [m.chiaveAudioFrase(f.chiave), f.testo]), "
        "...m.DIALOGHI_DEMO.flatMap(d => d.battute.map((b, i) => "
        "[m.chiaveAudioBattuta(d.chiave, i), b.testo]))])",
    ))
    return testi


def sintetizza(voce: PiperVoice, testo: str) -> np.ndarray:
    pezzi = voce.synthesize(testo, syn_config=SynthesisConfig(length_scale=LENTEZZA))
    campioni = np.concatenate([p.audio_int16_array for p in pezzi]).astype(np.float32) / 32768
    origine = voce.config.sample_rate
    tempi = np.arange(int(len(campioni) * FREQUENZA_OPUS / origine)) / FREQUENZA_OPUS
    ricampionati = np.interp(tempi, np.arange(len(campioni)) / origine, campioni)
    picco = float(np.max(np.abs(ricampionati))) or 1.0
    silenzio = np.zeros(int(FREQUENZA_OPUS * SILENZIO_FINALE_S), dtype=np.float32)
    return np.concatenate([ricampionati * (0.9 / picco), silenzio]).astype(np.float32)


def genera(voce: PiperVoice, testi: dict[str, str], uscita: Path, voce_onnx: str) -> None:
    uscita.mkdir(parents=True, exist_ok=True)
    for vecchio in uscita.glob("*.opus"):
        if vecchio.stem not in testi:
            vecchio.unlink()
    # Si rigenera solo ciò che è cambiato: la codifica Opus non dà mai gli stessi byte.
    file_indice = uscita / "indice.json"
    vecchio = json.loads(file_indice.read_text()) if file_indice.exists() else {}
    stessa_voce = vecchio.get("voce") == Path(voce_onnx).stem and vecchio.get("lentezza") == LENTEZZA
    vecchi_testi = vecchio.get("testi", {}) if stessa_voce else {}
    for chiave, testo in sorted(testi.items()):
        if vecchi_testi.get(chiave) == testo and (uscita / f"{chiave}.opus").exists():
            continue
        sf.write(uscita / f"{chiave}.opus", sintetizza(voce, testo), FREQUENZA_OPUS,
                 format="OGG", subtype="OPUS")
        print(f"  {chiave}.opus  «{testo}»")
    indice = {"voce": Path(voce_onnx).stem, "lentezza": LENTEZZA, "testi": dict(sorted(testi.items()))}
    (uscita / "indice.json").write_text(json.dumps(indice, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(testi)} audio in {uscita.relative_to(RADICE)}")


def main() -> int:
    argomenti = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    argomenti.add_argument("--voce", default=os.environ.get("PIPER_VOCE"))
    voce_onnx = argomenti.parse_args().voce
    if not voce_onnx or not Path(voce_onnx).exists():
        print("Manca il modello della voce: usa --voce o PIPER_VOCE (vedi l'intestazione).")
        return 1

    voce = PiperVoice.load(voce_onnx)
    genera(voce, leggi("./src/i18n/it.ts", "m.etichetteParlate"), USCITA_ETICHETTE, voce_onnx)
    genera(voce, testi_demo(), USCITA_DEMO, voce_onnx)
    return 0


if __name__ == "__main__":
    sys.exit(main())
