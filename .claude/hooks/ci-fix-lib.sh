#!/usr/bin/env bash
# Partagé par ci-watch.sh et ci-fix-guard.sh. L'état du workflow vit dans .git/ : jamais commité, propre à chaque clone.

MAX_ROUNDS=3
BUDGET_SECONDS=900

cd "$CLAUDE_PROJECT_DIR" || exit 0

branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null) || exit 0
state_dir="$(git rev-parse --absolute-git-dir)/ci-fix"
state_file="$state_dir/${branch//\//__}"

# Charge l'état si un workflow est en cours sur la branche. Un état de plus de 15 min est périmé : on le supprime.
load_state() {
  [ -f "$state_file" ] || return 1
  # shellcheck disable=SC1090
  . "$state_file"
  if [ $(( $(date +%s) - START )) -gt "$BUDGET_SECONDS" ]; then
    rm -f "$state_file"
    return 1
  fi
}

save_state() {
  mkdir -p "$state_dir"
  printf 'PR=%q\nSTART=%s\nROUND=%s\n' "$PR" "$START" "$ROUND" > "$state_file"
}

# Fichiers qu'un correctif n'a pas le droit de toucher (RM6) : tests, config de lint, CI.
FORBIDDEN_PATHS='(\.test\.|\.spec\.|(^|/)__tests__/|(^|/)eslint\.config\.|(^|/)\.eslintrc|^\.github/workflows/)'
