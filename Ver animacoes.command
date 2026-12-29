#!/bin/zsh -l
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "${0:A:h}" || exit 1
[ -d node_modules/three ] || npm install
npm run -s verificar && npm run -s ver
