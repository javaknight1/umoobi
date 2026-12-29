#!/usr/bin/env bash
# Bump package.json "version" for the next release.
#
# Auto-detects the bump from Conventional-Commits subjects since the last vX.Y.Z tag:
#   pre-1.0 (0.x beta, our case): breaking `!`/BREAKING CHANGE or feat -> MINOR; fix -> PATCH
#   post-1.0 (standard SemVer):   breaking -> MAJOR; feat -> MINOR; fix -> PATCH
#   nothing user-facing:          PATCH, with a warning
# In 0.x, MAJOR (1.0.0) is never automatic — leaving beta is a deliberate GA decision (--set).
#
# Override the computed version with --set X.Y.Z. The script REFUSES anything that isn't a
# strictly-higher valid semver than the current one (so 0.2.0 -> 0.1.0, or -> 0.2.0, is blocked).
#
# It edits package.json ONLY — it does not commit or tag, because pushing a tag triggers the
# deploy (RELEASING.md) and must stay an explicit step. It prints those next commands.
#
# Usage:
#   scripts/bump-version.sh              # auto-detect + apply
#   scripts/bump-version.sh --set 0.3.0  # force a specific version
#   scripts/bump-version.sh --dry-run    # show the decision, change nothing
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

DRY_RUN=false
OVERRIDE=""
while [ $# -gt 0 ]; do
  case "$1" in
    --set) OVERRIDE="${2:-}"; shift 2 ;;
    --set=*) OVERRIDE="${1#*=}"; shift ;;
    --dry-run) DRY_RUN=true; shift ;;
    -h|--help) grep '^#' "$0" | sed 's/^#\{1,\} \{0,1\}//'; exit 0 ;;
    *) echo "error: unknown argument '$1'" >&2; exit 2 ;;
  esac
done

is_semver() { [[ "$1" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; }
# strictly_greater A B -> exit 0 when A > B (numeric per-field compare)
strictly_greater() {
  local -a a b; IFS=. read -ra a <<<"$1"; IFS=. read -ra b <<<"$2"
  for i in 0 1 2; do
    (( a[i] > b[i] )) && return 0
    (( a[i] < b[i] )) && return 1
  done
  return 1  # equal
}

CURRENT=$(node -p "require('./package.json').version")
is_semver "$CURRENT" || { echo "error: package.json version '$CURRENT' is not X.Y.Z" >&2; exit 1; }
IFS=. read -r MA MI PA <<<"$CURRENT"

LAST_TAG=$(git tag --list 'v*' --sort=-v:refname | head -1)
if [ -n "$LAST_TAG" ]; then RANGE="${LAST_TAG}..HEAD"; else RANGE="HEAD"; fi
COUNT=$(git rev-list --count "$RANGE")
BODIES=$(git log --no-merges --pretty='%s%n%b' "$RANGE" 2>/dev/null || true)

has() { grep -qE "$1" <<<"$BODIES"; }
breaking=false; feat=false; fix=false
has '^[a-z]+(\([^)]*\))?!:' && breaking=true
has 'BREAKING CHANGE'       && breaking=true
has '^feat(\([^)]*\))?!?:'  && feat=true
has '^fix(\([^)]*\))?!?:'   && fix=true

# Decide the bump.
reason=""
if (( MA >= 1 )); then
  if   $breaking; then bump=major; reason="breaking change"
  elif $feat;     then bump=minor; reason="feat"
  elif $fix;      then bump=patch; reason="fix"
  else                 bump=patch; reason="no feat/fix"
  fi
else
  if   $breaking; then bump=minor; reason="breaking change (0.x → MINOR; MAJOR/1.0 is a manual GA call)"
  elif $feat;     then bump=minor; reason="feat"
  elif $fix;      then bump=patch; reason="fix"
  else                 bump=patch; reason="no feat/fix"
  fi
fi
case "$bump" in
  major) AUTO="$((MA+1)).0.0" ;;
  minor) AUTO="${MA}.$((MI+1)).0" ;;
  patch) AUTO="${MA}.${MI}.$((PA+1))" ;;
esac

TARGET="${OVERRIDE:-$AUTO}"

# --- report ---
echo "current version : $CURRENT"
echo "since tag        : ${LAST_TAG:-<none>}  (${COUNT} commit(s))"
if $breaking || $feat || $fix; then
  echo "user-facing commits driving the bump:"
  grep -E '^(feat|fix)(\([^)]*\))?!?:' <<<"$BODIES" | sed 's/^/  - /' || true
fi
echo "auto bump        : $bump  ($reason) → $AUTO"
[ -n "$OVERRIDE" ] && echo "override (--set) : $OVERRIDE"
echo "target version   : $TARGET"

# --- warnings ---
(( COUNT == 0 )) && echo "⚠  no commits since ${LAST_TAG:-repo start} — nothing to release." >&2
if ! $breaking && ! $feat && ! $fix && (( COUNT > 0 )); then
  echo "⚠  no feat/fix commits since ${LAST_TAG:-repo start} — nothing user-facing; defaulting to a patch." >&2
fi

# --- validate the target ---
if ! is_semver "$TARGET"; then
  echo "error: '$TARGET' is not a valid version (expected X.Y.Z)." >&2; exit 1
fi
if ! strictly_greater "$TARGET" "$CURRENT"; then
  echo "error: refusing to set $CURRENT → $TARGET — the new version must be strictly higher." >&2; exit 1
fi

# --- apply ---
if $DRY_RUN; then
  echo "dry-run: package.json left at $CURRENT."
  exit 0
fi
node -e '
  const fs=require("fs"), p="package.json";
  const j=JSON.parse(fs.readFileSync(p,"utf8"));
  j.version=process.argv[1];
  fs.writeFileSync(p, JSON.stringify(j,null,2)+"\n");
' "$TARGET"
echo "✓ package.json → $TARGET"
echo
echo "next:"
echo "  git commit -am \"release: v$TARGET\" && git push origin main"
echo "  git tag v$TARGET && git push origin v$TARGET   # ⚠ this deploys (alpha on frodo today)"
