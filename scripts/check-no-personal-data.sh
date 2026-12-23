#!/bin/sh
# PRIV-3: nessun dato personale nel repository.
# Senza argomenti controlla i file già in git; con --staged controlla quelli in procinto di commit.
set -eu

if [ "${1:-}" = "--staged" ]; then
  file=$(git diff --cached --name-only --diff-filter=ACMR)
else
  file=$(git ls-files)
fi

vietati=$(printf '%s\n' "$file" | grep -E '^(content|backup)/|\.parolemie\.zip$|-backup\.zip$' || true)

if [ -n "$vietati" ]; then
  echo "PRIV-3: questi file possono contenere dati personali e non vanno nel repository:" >&2
  printf '  %s\n' $vietati >&2
  echo "Per sviluppo e test usa solo il pacchetto dimostrativo in src/demo/." >&2
  exit 1
fi
