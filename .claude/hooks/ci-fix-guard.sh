#!/usr/bin/env bash
# PreToolUse : pendant qu'un workflow de correction CI tourne sur la branche, bloque ce qu'il n'a pas le droit de faire
# (RM5, RM6, RM8). Hors workflow, ne bloque rien.

input=$(cat)

. "$(dirname "$0")/ci-fix-lib.sh"

load_state || exit 0

stop_msg="Arrête le workflow de correction CI : ne contourne pas ce blocage, explique à l'utilisateur pourquoi la seule correction passe par là, puis termine le workflow avec \`rm '$state_file'\`."

block() {
  echo "[KOM-13] Bloqué : $1" >&2
  echo "$stop_msg" >&2
  exit 2
}

tool=$(jq -r '.tool_name' <<<"$input")

case "$tool" in
  Edit|Write|MultiEdit|NotebookEdit)
    path=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // ""' <<<"$input")
    rel=${path#"$CLAUDE_PROJECT_DIR"/}
    grep -qE "$FORBIDDEN_PATHS" <<<"$rel" && block "\`$rel\` est un test, une config de lint ou la CI (RM6)."
    ;;
  Bash)
    cmd=$(jq -r '.tool_input.command // ""' <<<"$input")
    case "$cmd" in
      *"gh pr merge"*) block "le workflow ne merge jamais la PR (RM8)." ;;
    esac
    case "$cmd" in
      *"git push"*)
        grep -qE '(^|[ :])(dev|main)([ ;&|]|$)' <<<"$cmd" && block "push vers dev ou main (RM5)."
        [ "$branch" = dev ] || [ "$branch" = main ] && block "la branche courante est $branch (RM5)."
        bad=$(git diff --name-only '@{u}..HEAD' 2>/dev/null | grep -E "$FORBIDDEN_PATHS")
        [ -n "$bad" ] && block "les commits à pousser touchent un test, la config de lint ou la CI (RM6) : $(tr '\n' ' ' <<<"$bad")"
        git diff '@{u}..HEAD' 2>/dev/null | grep -qE '^\+.*eslint-disable' && block "les commits à pousser ajoutent un eslint-disable (RM6)."
        ;;
    esac
    ;;
esac

exit 0
