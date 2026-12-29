#!/usr/bin/env bash
# Publish the GitHub Release (the changelog) for the pushed tag. Called by
# .github/workflows/deploy.yml.
#
# We push straight to main with no PRs, so GitHub's --generate-notes (which lists merged
# PRs) would be nearly empty. Build the notes from the commit subjects in this tag's range
# instead. Requires GH_TOKEN, plus a full-history checkout with tags (fetch-depth: 0) so
# `git describe` can find the previous tag.
#
# The changelog is user-facing, so housekeeping commits are filtered out by their
# Conventional-Commits type prefix: chore/docs/ci/build/test/style/release, plus bare TODO:
# notes. Only feature/fix (and unprefixed) commits survive. Prefix your commits accordingly.
set -euo pipefail

prev=$(git describe --tags --abbrev=0 "${GITHUB_REF_NAME}^" 2>/dev/null || true)
if [ -n "$prev" ]; then
  range="$prev..${GITHUB_REF_NAME}"
  footer="**Full changelog**: ${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/compare/${prev}...${GITHUB_REF_NAME}"
else
  range="${GITHUB_REF_NAME}"
  footer=""
fi

# grep returns non-zero when it filters everything out; tolerate that under pipefail.
if [ -z "$prev" ]; then
  changes="- First release."
else
changes=$(git log --no-merges --pretty='- %s (%h)' "$range" \
  | grep -vE '^- (chore|docs|ci|build|test|style|release)(\([^)]*\))?:' \
  | grep -vE '^- TODO:' || true)
fi

{
  echo "## What changed"
  echo
  if [ -n "$changes" ]; then
    echo "$changes"
  else
    echo "_No user-facing changes in this release._"
  fi
  echo
  echo "$footer"
} > release-notes.md

gh release create "$GITHUB_REF_NAME" --title "$GITHUB_REF_NAME" --notes-file release-notes.md --verify-tag
