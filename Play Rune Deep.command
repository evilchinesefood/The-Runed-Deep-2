#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -f dist/index.html ]]; then
  [[ -d node_modules ]] || npm ci
  npm run build
fi
exec node scripts/play.mjs --open
