#!/usr/bin/env bash
# Stop hook : lance le lint. En cas d'erreur, exit 2 renvoie la sortie à Claude pour qu'il corrige.

input=$(cat)

# Déjà relancé par ce hook : on ne bloque pas une 2e fois, sinon boucle infinie.
if [ "$(echo "$input" | jq -r '.stop_hook_active // false')" = "true" ]; then
  exit 0
fi

cd "$CLAUDE_PROJECT_DIR" || exit 0

# Le shell du hook n'hérite pas forcément de Node 24 (cf. .nvmrc).
if [ -s "$HOME/.nvm/nvm.sh" ]; then
  . "$HOME/.nvm/nvm.sh" >/dev/null
  nvm use >/dev/null 2>&1
fi

if ! output=$(pnpm lint 2>&1); then
  echo "pnpm lint échoue, corrige les erreurs :" >&2
  echo "$output" >&2
  exit 2
fi
