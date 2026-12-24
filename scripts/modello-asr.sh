#!/bin/sh
# ASR-1, PERF-4, decisione J1: prepara il modello italiano piccolo di Vosk (Apache 2.0)
# in public/models/, che non va nel repository (.gitignore) e non entra nella precache.
# Lo usa la pubblicazione su GitHub Pages; in locale serve solo per provare il riconoscimento.
# Scarica lo zip ufficiale una volta sola, ne controlla l'impronta e lo riconfeziona in .tar.gz,
# il formato che vosk-browser estrae.
set -eu

NOME=vosk-model-small-it-0.22
URL="https://alphacephei.com/vosk/models/$NOME.zip"
SHA256=9ec65e75861d1c6c2e457cccd932705340dcdf233f5b239f00733b4de0bf3267

radice=$(cd "$(dirname "$0")/.." && pwd)
destinazione="$radice/public/models/$NOME.tar.gz"
cache="${MODELLO_ASR_CACHE:-$radice/node_modules/.cache/modello-asr}"

if [ -f "$destinazione" ]; then
  echo "Modello già pronto: public/models/$NOME.tar.gz"
  exit 0
fi

mkdir -p "$cache" "$radice/public/models"
zip="$cache/$NOME.zip"
if [ ! -f "$zip" ]; then
  echo "Scarico $URL (circa 48 MB)…"
  curl -fsSL -o "$zip.parziale" "$URL"
  mv "$zip.parziale" "$zip"
fi

echo "$SHA256  $zip" | sha256sum -c - >/dev/null || {
  echo "Impronta SHA-256 diversa da quella attesa: tolgo lo zip scaricato." >&2
  rm -f "$zip"
  exit 1
}

lavoro=$(mktemp -d)
trap 'rm -rf "$lavoro"' EXIT
unzip -q "$zip" -d "$lavoro"
# Una sola cartella in cima: vosk-browser la toglie quando estrae.
tar -C "$lavoro" -czf "$destinazione.parziale" "$NOME"
mv "$destinazione.parziale" "$destinazione"
echo "Modello pronto: public/models/$NOME.tar.gz ($(du -h "$destinazione" | cut -f1))"
