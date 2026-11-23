#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
[[ -d node_modules/qrcode-generator && -x node_modules/.bin/vite ]] || npm ci
npm run build
exec node scripts/play.mjs --phone --open
