#!/usr/bin/env python3
"""
Genera le etichette parlate dei pulsanti (A11Y-1) in public/audio/ui/<chiave>.opus.

Si usa solo in fase di sviluppo: l'app non fa sintesi vocale e non scarica nulla.
Voce: Piper `it_IT-paola-medium` (dati CC0; modello di base addestrato su Hi-Fi TTS,
CC BY 4.0), a velocità lenta (length_scale 1.6). Vedi README.

Requisiti, in un ambiente Python a parte:
    pip install piper-tts==1.9.2 soundfile==0.14.0 numpy
e il modello della voce (file .onnx e .onnx.json) da
    https://huggingface.co/rhasspy/piper-voices/tree/main/it/it_IT/paola/medium

Uso:
    python scripts/genera-audio-etichette.py --voce /percorso/it_IT-paola-medium.onnx
oppure, dalla radice del progetto, con PIPER_PYTHON e PIPER_VOCE impostati:
    npm run audio:etichette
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
USCITA = RADICE / "public" / "audio" / "ui"
LENTEZZA = 1.6
# Opus accetta solo 8, 12, 16, 24 o 48 kHz: la voce è a 22,05 kHz.
FREQUENZA_OPUS = 24000
SILENZIO_FINALE_S = 0.15


def leggi_etichette() -> dict[str, str]:
    codice = (
        "import('./src/i18n/it.ts')"
        ".then(m => process.stdout.write(JSON.stringify(m.etichetteParlate)))"
    )
    uscita = subprocess.run(
        ["node", "--experimental-strip-types", "--no-warnings", "-e", codice],
        cwd=RADICE,
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(uscita.stdout)


def sintetizza(voce: PiperVoice, testo: str) -> np.ndarray:
    pezzi = voce.synthesize(testo, syn_config=SynthesisConfig(length_scale=LENTEZZA))
    campioni = np.concatenate([p.audio_int16_array for p in pezzi]).astype(np.float32) / 32768
    origine = voce.config.sample_rate
    tempi = np.arange(int(len(campioni) * FREQUENZA_OPUS / origine)) / FREQUENZA_OPUS
    ricampionati = np.interp(tempi, np.arange(len(campioni)) / origine, campioni)
    picco = float(np.max(np.abs(ricampionati))) or 1.0
    silenzio = np.zeros(int(FREQUENZA_OPUS * SILENZIO_FINALE_S), dtype=np.float32)
    return np.concatenate([ricampionati * (0.9 / picco), silenzio]).astype(np.float32)


def main() -> int:
    argomenti = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    argomenti.add_argument("--voce", default=os.environ.get("PIPER_VOCE"))
    voce_onnx = argomenti.parse_args().voce
    if not voce_onnx or not Path(voce_onnx).exists():
        print("Manca il modello della voce: usa --voce o PIPER_VOCE (vedi l'intestazione).")
        return 1

    etichette = leggi_etichette()
    voce = PiperVoice.load(voce_onnx)
    USCITA.mkdir(parents=True, exist_ok=True)
    for vecchio in USCITA.glob("*.opus"):
        if vecchio.stem not in etichette:
            vecchio.unlink()
    for chiave, testo in sorted(etichette.items()):
        sf.write(USCITA / f"{chiave}.opus", sintetizza(voce, testo), FREQUENZA_OPUS,
                 format="OGG", subtype="OPUS")
        print(f"  {chiave}.opus  «{testo}»")
    indice = {"voce": Path(voce_onnx).stem, "lentezza": LENTEZZA, "testi": dict(sorted(etichette.items()))}
    (USCITA / "indice.json").write_text(json.dumps(indice, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(etichette)} etichette in {USCITA.relative_to(RADICE)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
