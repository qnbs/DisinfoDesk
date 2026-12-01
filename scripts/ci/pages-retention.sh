#!/usr/bin/env bash
# Keeps the newest github-pages deployment records and deletes older, inactive history.
# Touches nothing else: no environments, runs, artifacts, releases, tags or packages.
# Usage: GH_TOKEN=… REPO=owner/name DRY_RUN=true|false [KEEP=3] pages-retention.sh
set -euo pipefail
: "${REPO:?}"
keep="${KEEP:-3}"
dry_run="${DRY_RUN:-true}"
environment=github-pages

case "$keep" in
  *[!0-9]*) echo "KEEP must be a number"; exit 2 ;;
esac
[ "$keep" -ge 3 ] || { echo "KEEP must be at least 3"; exit 2; }

list() {
  gh api --paginate "repos/$REPO/deployments?environment=$environment&per_page=100" \
    --jq '.[] | select(.environment == "github-pages") | [.id, .created_at, .sha[0:7]] | @tsv' |
    sort -t$'\t' -k2,2r -k1,1nr
}

latest_state() { gh api "repos/$REPO/deployments/$1/statuses?per_page=1" --jq '.[0].state // "unknown"'; }

records="$(list)"
total="$(grep -c . <<<"$records" || true)"
echo "records before: $total, keeping the newest $keep (dry run: $dry_run)"

# The newest successful record is the live site, wherever it is in the list.
live=""
while IFS=$'\t' read -r id _; do
  [ -n "$id" ] || continue
  if [ "$(latest_state "$id")" = success ]; then live="$id"; break; fi
done <<<"$records"
[ -n "$live" ] || { echo "No successful deployment found; refusing to delete anything."; exit 1; }
echo "live record: $live"

position=0 deleted=0 protected=0
while IFS=$'\t' read -r id created sha; do
  [ -n "$id" ] || continue
  position=$((position + 1))
  [ "$position" -gt "$keep" ] || continue
  state="$(latest_state "$id")"
  case "$state" in
    success | inactive | failure | error) ;;
    *) echo "protect $id $created $sha (state: $state)"; protected=$((protected + 1)); continue ;;
  esac
  if [ "$id" = "$live" ]; then
    echo "protect $id $created $sha (live)"; protected=$((protected + 1)); continue
  fi
  if [ "$dry_run" != false ]; then
    echo "would delete $id $created $sha ($state)"; deleted=$((deleted + 1)); continue
  fi
  # Only inactive records can be deleted.
  [ "$state" = inactive ] || gh api --silent -X POST "repos/$REPO/deployments/$id/statuses" -f state=inactive
  gh api --silent -X DELETE "repos/$REPO/deployments/$id"
  echo "deleted $id $created $sha"
  deleted=$((deleted + 1))
done <<<"$records"

echo "candidates handled: $deleted, protected beyond the newest $keep: $protected"
echo "records after: $(list | grep -c . || true)"
