#!/bin/bash
# Deploys origin/main on the VPS. Launched by server.js after a verified GitHub push webhook.
# Shared box: the build runs in its own capped cgroup (pattern copied from the FantasyFootball
# deploy), into a scratch dir, and is swapped in only when it succeeds. Only the `cfp` pm2 app
# is ever touched.
set -u
APP_DIR="/var/www/CollegeFootballPlayoff"
LOG_FILE="/var/log/webhook_deploy_cfp.log"
LOCK_FILE="/tmp/cfp-deploy.lock"
PENDING_FILE="/tmp/cfp-deploy.pending"
MAX_BUILD_PASSES=3
PM2_NAME="cfp"
BUILD_DIR=".next-build"
BUILD_MEMORY_MAX=1400M
BUILD_SWAP_MAX=1536M
FF_STATUS_FILE="/var/lib/fantasy-deploy/status.json"
FF_WAIT_STEP_S=15
FF_WAIT_MAX_S=900
MIN_CHUNKS=5
# Published for FantasyFootball deploys to check before they build (same shape as theirs).
STATUS_DIR="/var/lib/cfp-deploy"
STATUS_FILE="$STATUS_DIR/status.json"

# Everything runs inside main() so bash has parsed the whole script before `git reset` rewrites
# this file underneath it.
main() {
exec >> "$LOG_FILE" 2>&1
log() { echo "[$(date '+%F %T')] $1"; }
DEPLOY_STATE=""
DEPLOY_STARTED=""
write_status() {  # <running|deployed|failed>, written atomically
  DEPLOY_STATE=$1
  mkdir -p "$STATUS_DIR"
  local tmp="$STATUS_FILE.tmp.$$"
  printf '{"state":"%s","commit":"%s","started":"%s","updated":"%s"}\n' \
    "$1" "$(git -C "$APP_DIR" rev-parse --short HEAD 2>/dev/null)" "$DEPLOY_STARTED" "$(date -u +%FT%TZ)" > "$tmp" \
    && mv -f "$tmp" "$STATUS_FILE"
}
fail() { log "DEPLOY FAILED: $1 (live build untouched)"; rm -rf "$APP_DIR/$BUILD_DIR"; write_status failed; exit 1; }

exec 200>"$LOCK_FILE"
# A push during a deploy leaves a marker; the running deploy rebuilds from it before swapping.
flock -n 200 || { touch "$PENDING_FILE"; log "Deploy in progress; queued this push"; exit 0; }
# Any exit while still "running" (error, signal) is recorded as failed.
trap '[ "$DEPLOY_STATE" = running ] && write_status failed' EXIT
trap 'exit 143' TERM INT HUP
cd "$APP_DIR" || fail "cannot cd to $APP_DIR"

# Two Next builds at once don't fit in RAM, so wait out a FantasyFootball deploy.
ff_building() {
  grep -q '"state":"running"' "$FF_STATUS_FILE" 2>/dev/null || pgrep -f "FantasyFootball.*deploy_webhook" >/dev/null
}
waited=0
while ff_building; do
  [ "$waited" -ge "$FF_WAIT_MAX_S" ] && fail "FantasyFootball deploy still running after ${FF_WAIT_MAX_S}s"
  log "FantasyFootball deploy running; waiting"
  sleep "$FF_WAIT_STEP_S"; waited=$((waited + FF_WAIT_STEP_S))
done

CONTAINED_WRAPPER='
label=$0
echo 1000 > /proc/self/oom_score_adj
cg=/sys/fs/cgroup$(sed -n "s/^0:://p" /proc/self/cgroup)
rc=0; "$@" || rc=$?
echo "[$(date +%T)] $label: cgroup peak $(( $(cat "$cg/memory.peak" 2>/dev/null || echo 0) / 1048576 ))MB RAM + $(( $(cat "$cg/memory.swap.peak" 2>/dev/null || echo 0) / 1048576 ))MB swap, oom_kill=$(sed -n "s/^oom_kill //p" "$cg/memory.events" 2>/dev/null), exit $rc"
exit $rc'
run_contained() {  # <label> <command...>
  local label=$1; shift
  local unit="cfp-deploy-$label-$(date +%s)-$$" rc=0
  systemd-run --scope --quiet --collect --unit="$unit" \
    -p MemoryMax="$BUILD_MEMORY_MAX" -p MemorySwapMax="$BUILD_SWAP_MAX" -p OOMPolicy=continue \
    /bin/bash -c "$CONTAINED_WRAPPER" "$label" "$@" || rc=$?
  systemctl stop "$unit.scope" >/dev/null 2>&1 || true
  return $rc
}
git_() { git -c gc.auto=0 -c maintenance.auto=false -c fetch.unpackLimit=1 "$@"; }

log "Deploy starting"
DEPLOY_STARTED=$(date -u +%FT%TZ)
write_status running
pass=0
while :; do
  pass=$((pass + 1))
  rm -f "$PENDING_FILE"
  git_ fetch origin main || fail "git fetch"
  git_ reset --hard origin/main || fail "git reset"
  log "At $(git rev-parse --short HEAD)"
  write_status running

  PKG_STAMP=node_modules/.deploy-package-json.md5
  WANT=$(md5sum package.json package-lock.json | md5sum | cut -d' ' -f1)
  if [ "$WANT" != "$(cat "$PKG_STAMP" 2>/dev/null)" ]; then
    log "Dependencies changed; npm ci (the running app keeps its loaded modules until restart)"
    run_contained install npm ci --no-audit --no-fund || fail "npm ci left node_modules incomplete; fix before the next pm2 restart"
    echo "$WANT" > "$PKG_STAMP"
  fi

  rm -rf "$BUILD_DIR"
  NEXT_DIST_DIR="$BUILD_DIR" NEXT_TELEMETRY_DISABLED=1 run_contained build npx next build || fail "next build"
  git_ checkout -- tsconfig.json next-env.d.ts 2>/dev/null || true
  [ -f "$BUILD_DIR/BUILD_ID" ] || fail "no BUILD_ID"
  CHUNKS=$(ls "$BUILD_DIR"/static/chunks/*.js 2>/dev/null | wc -l)
  [ "$CHUNKS" -ge "$MIN_CHUNKS" ] || fail "only $CHUNKS chunks"
  [ -f "$PENDING_FILE" ] && [ "$pass" -lt "$MAX_BUILD_PASSES" ] || break
  log "A newer push arrived during the build; rebuilding before the swap"
done

rm -rf .next.old
[ -d .next ] && mv .next .next.old
mv "$BUILD_DIR" .next
log "Build $(cat .next/BUILD_ID) swapped in; restarting $PM2_NAME"
# pm2 restart kills this script along with the app, so record success first.
write_status deployed
pm2 restart "$PM2_NAME"
}
main "$@"
