#!/usr/bin/env bash
# Opens publish.sh in its own window, so it outlives the agent that started it, and waits until it is ready or fails.
# Usage: launch.sh [--no-deploy] [--force]   (the options of publish.sh)
set -eo pipefail

SELF="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/launch.sh"
ROOT="$(cd "$(dirname "$SELF")/../../.." && pwd)"
PUBLISH_HOST=DESKTOP-RCMC353
LOG="${TMPDIR:-/tmp}/infinity-grove-publish.log"
PID_FILE="${TMPDIR:-/tmp}/infinity-grove-publish.pid"
WAIT_SECONDS="${WAIT_SECONDS:-570}"
cd "$ROOT"

# Inside the new window: the output goes to the log the launcher reads
if [ "$1" = "--in-window" ]; then
  shift
  echo $$ >"$PID_FILE"
  echo "publish.sh is running. Log: $LOG"
  echo "Ctrl+C here stops the watcher, the tunnel and the deploy containers."
  trap : INT
  status=0
  ./publish.sh "$@" >>"$LOG" 2>&1 || status=$?
  echo "publish.sh exited with $status" >>"$LOG"
  exit "$status"
fi

for arg in "$@"; do
  case "$arg" in
    --no-deploy | --force) ;;
    *) echo "Unknown option: $arg"; exit 2 ;;
  esac
done

if [ "$(hostname | tr '[:lower:]' '[:upper:]')" != "$PUBLISH_HOST" ]; then
  echo "This is $(hostname), not the publish computer ($PUBLISH_HOST): publish.sh was not started."
  exit 1
fi

window_alive() {
  local pid
  pid="$(cat "$PID_FILE" 2>/dev/null)" || return 1
  [ -n "$pid" ] && cat "/proc/$pid/cmdline" 2>/dev/null | tr '\0' ' ' | grep -q -- '--in-window'
}

if window_alive && grep -q '^Running: slot' "$LOG"; then
  # Already up: publish.sh prints the tunnel and the slot and ends, but with a dead tunnel it would start a second stack
  tunnel="$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' .deploy-state | head -n 1 || true)"
  code="$(curl -s -o /dev/null -m 10 -w '%{http_code}' "$tunnel/progress" || true)"
  case "$code" in
    "" | 000 | 5*)
      echo "publish.sh is running but its tunnel does not answer. Press Ctrl+C in its window, then run /publish again."
      exit 1 ;;
  esac
  exec ./publish.sh "$@"
fi

if window_alive; then
  echo "publish.sh is already starting; waiting for it."
else
  : >"$LOG"
  rm -f "$PID_FILE"
  LAUNCH_BASH="$(cygpath -w "$(command -v bash)")" LAUNCH_ARGS="-l \"$(cygpath -m "$SELF")\" --in-window $*" \
    powershell.exe -NoProfile -Command 'Start-Process -FilePath $env:LAUNCH_BASH -ArgumentList $env:LAUNCH_ARGS'
fi

for ((i = 0; i < WAIT_SECONDS; i += 2)); do
  if grep -q '^publish.sh exited with' "$LOG"; then
    cat "$LOG"
    grep -q '^publish.sh exited with 0' "$LOG" && exit 0
    exit 1
  fi
  if grep -q '^Running: slot' "$LOG"; then
    cat "$LOG"
    exit 0
  fi
  sleep 2
done
tail -n 30 "$LOG"
echo "publish.sh is still starting after $WAIT_SECONDS s. Log: $LOG"
exit 3
