#!/usr/bin/env bash
# PostToolUse asynchrone (asyncRewake) : après un `gh pr create` ou un `git push` lancé par Claude Code, attend la fin
# de la CI de la PR et réveille Claude (exit 2) quand il y a une correction à faire ou un compte rendu à donner.
# Une PR ouverte à la main ne passe jamais par ici : un hook ne voit que les commandes de Claude (RM1).

input=$(cat)
cmd=$(jq -r '.tool_input.command // ""' <<<"$input")

case "$cmd" in
  *"gh pr create"*) event=create ;;
  *"git push"*) event=push ;;
  *) exit 0 ;;
esac

. "$(dirname "$0")/ci-fix-lib.sh"

if [ "$event" = create ]; then
  PR=$(jq -r '.tool_response.stdout // ""' <<<"$input" | grep -oE 'https://github\.com/[^ ]+/pull/[0-9]+' | tail -1)
  [ -n "$PR" ] || PR=$(gh pr view --json url -q .url 2>/dev/null)
  [ -n "$PR" ] || exit 0
  START=$(date +%s)
  ROUND=0
  save_state
else
  load_state || exit 0
  # Push refusé ou vers une autre branche : rien de nouveau à surveiller.
  [ "$(git rev-parse '@{u}' 2>/dev/null)" = "$(git rev-parse HEAD)" ] || exit 0
  ROUND=$((ROUND + 1))
  save_state
fi

sha=$(git rev-parse HEAD)
deadline=$((START + BUDGET_SECONDS))
no_checks_since=$(date +%s)
outcome=timeout

while [ "$(date +%s)" -lt "$deadline" ]; do
  head=$(gh pr view "$PR" --json headRefOid -q .headRefOid 2>/dev/null)
  if [ "$head" = "$sha" ]; then
    checks=$(gh pr checks "$PR" --json name,bucket,link 2>/dev/null)
    total=$(jq 'length' <<<"${checks:-[]}" 2>/dev/null || echo 0)
    if [ "$total" -gt 0 ]; then
      if [ "$(jq '[.[] | select(.bucket == "pending")] | length' <<<"$checks")" -eq 0 ]; then
        failed=$(jq -c '[.[] | select(.bucket == "fail" or .bucket == "cancel")]' <<<"$checks")
        if [ "$(jq length <<<"$failed")" -eq 0 ]; then outcome=green; else outcome=red; fi
        break
      fi
    elif [ $(( $(date +%s) - no_checks_since )) -gt 180 ]; then
      # Aucune CI sur ce repo ou cette PR : rien à faire.
      rm -f "$state_file"
      exit 0
    fi
  fi
  sleep 15
done

elapsed_min=$(( ($(date +%s) - START) / 60 ))
report="Pour chaque échec : la cause trouvée et la correction poussée (ou pourquoi elle n'a pas pu l'être)."

case "$outcome" in
  green)
    rm -f "$state_file"
    [ "$ROUND" -eq 0 ] && exit 0
    echo "[KOM-13] CI verte sur $PR après $ROUND correction(s), en ${elapsed_min} min. Fais le compte rendu à l'utilisateur. $report Ne merge pas la PR." >&2
    exit 2
    ;;
  timeout)
    rm -f "$state_file"
    echo "[KOM-13] 15 min écoulées sans CI verte sur $PR. Arrête le workflow, ne pousse plus rien, et préviens l'utilisateur. $report" >&2
    exit 2
    ;;
esac

logs=""
for link in $(jq -r '.[].link' <<<"$failed"); do
  run_id=$(grep -oE '/runs/[0-9]+' <<<"$link" | grep -oE '[0-9]+')
  [ -n "$run_id" ] || continue
  logs+=$'\n'"--- run $run_id ($link) ---"$'\n'
  logs+=$(gh run view "$run_id" --log-failed 2>&1 | tail -n 150)
done

if [ "$ROUND" -ge "$MAX_ROUNDS" ]; then
  rm -f "$state_file"
  {
    echo "[KOM-13] CI toujours rouge sur $PR après $ROUND tours de correction. Arrête le workflow, ne pousse plus rien, et préviens l'utilisateur. $report"
    echo "Logs du dernier échec :$logs"
  } >&2
  exit 2
fi

cat >&2 <<EOF
[KOM-13] La CI de la PR $PR est rouge (tour $((ROUND + 1))/$MAX_ROUNDS, ${elapsed_min} min écoulées sur 15).
L'utilisateur a autorisé ce workflow à corriger, commit et pousser sur la branche de la PR sans redemander.

Fais ceci :
1. Lis les logs ci-dessous et trouve la cause.
2. Corrige dans le code, sur la branche \`$branch\` uniquement. Commit (Conventional Commits) puis \`git push\`. La CI sera resurveillée automatiquement.

Interdits :
- Pousser sur \`dev\` ou \`main\` (RM5).
- Modifier, supprimer ou désactiver un test, une règle de lint (y compris un commentaire eslint-disable) ou le fichier de CI (RM6).
- Retirer ce que la PR apporte. Ex. : dépendance ajoutée et lockfile périmé, on met à jour le lockfile, on ne retire pas la dépendance (RM7).
- Merger la PR (RM8).

Si la seule correction possible enfreint RM6 ou RM7, ou si l'échec ne se corrige pas dans le code (secret manquant, panne GitHub, test instable) :
ne pousse rien, explique la cause à l'utilisateur, puis termine le workflow avec \`rm '$state_file'\`.

Logs des jobs en échec :$logs
EOF
exit 2
