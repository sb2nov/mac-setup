#!/usr/bin/env bash
set -euo pipefail

# Publish a verified build through a disposable checkout. Replacing the tracked
# tree first is essential on macOS: copying python/ over Python/ keeps the old
# directory casing and produces broken URLs when GitHub serves the result.
repo_root="$(git rev-parse --show-toplevel)"
cd "$repo_root"
dry_run=false
if [[ "${1:-}" == "--dry-run" && $# == 1 ]]; then
  dry_run=true
elif [[ $# != 0 ]]; then
  echo "Usage: $0 [--dry-run]" >&2
  exit 1
fi

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Commit or stash source changes before publishing." >&2
  exit 1
fi

yarn install --frozen-lockfile
yarn run build
node scripts/verify-build.js build
source_hash="$(git rev-parse --short HEAD)"

git fetch origin gh-pages
deploy_tmp="$(mktemp -d "${TMPDIR:-/tmp}/mac-setup-deploy.XXXXXX")"
deploy_tree="$deploy_tmp/site"
cleanup() {
  git -C "$repo_root" worktree remove --force "$deploy_tree" 2>/dev/null || true
  rm -rf "$deploy_tmp"
}
trap cleanup EXIT

git worktree add --detach "$deploy_tree" origin/gh-pages
# All removals are confined to the disposable deployment checkout.
git -C "$deploy_tree" rm -r --quiet --ignore-unmatch .
cp -R "$repo_root/build/." "$deploy_tree/"
node "$repo_root/scripts/verify-build.js" "$deploy_tree"
git -C "$deploy_tree" add --all

if git -C "$deploy_tree" diff --cached --quiet; then
  echo "The published build is already up to date."
elif $dry_run; then
  git -C "$deploy_tree" diff --cached --stat
  echo "Dry run complete; gh-pages was not changed."
else
  git -C "$deploy_tree" commit -m "Deploy Docusaurus version from main@$source_hash"
  # A regular push rejects concurrent deployments instead of overwriting them.
  git -C "$deploy_tree" push origin HEAD:refs/heads/gh-pages
fi
