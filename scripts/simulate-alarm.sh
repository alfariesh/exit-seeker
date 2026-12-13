#!/usr/bin/env bash
# Sends a SIMULATED liquidity drop for an armed token through the real alarm path (ROADMAP 4.3, DATA.md §6
# POST /admin/simulate). The event and the push are labelled "Simulated" everywhere.
#
#   scripts/simulate-alarm.sh <wallet> <mint> [dropPct=60] [drain|dump]
#
# The admin token is read from ~/keys/exit-admin-token and handed to curl on stdin, so it never appears on the
# screen, in the shell history or in the process list.
set -euo pipefail

API_URL="${EXIT_API_URL:-https://exit-api.alfarieshsalman.workers.dev}"
TOKEN_FILE="${EXIT_ADMIN_TOKEN_FILE:-$HOME/keys/exit-admin-token}"

if [[ $# -lt 2 ]]; then
  echo "usage: $0 <wallet> <mint> [dropPct=60] [drain|dump]" >&2
  exit 2
fi
WALLET="$1"
MINT="$2"
DROP="${3:-60}"
KIND="${4:-drain}"

if [[ ! "$DROP" =~ ^[0-9]+(\.[0-9]+)?$ ]] || [[ "$KIND" != "drain" && "$KIND" != "dump" ]]; then
  echo "dropPct must be a number (1-99) and kind drain or dump" >&2
  exit 2
fi
if [[ ! -r "$TOKEN_FILE" ]]; then
  echo "admin token file not found: $TOKEN_FILE" >&2
  exit 1
fi

BODY=$(printf '{"wallet":"%s","mint":"%s","dropPct":%s,"kind":"%s"}' "$WALLET" "$MINT" "$DROP" "$KIND")
printf 'Authorization: Bearer %s\n' "$(tr -d '\r\n' <"$TOKEN_FILE")" |
  curl --silent --show-error --fail-with-body \
    --header @- \
    --header 'content-type: application/json' \
    --data "$BODY" \
    "$API_URL/v1/admin/simulate"
echo
