#!/usr/bin/env bash
# Looks for secret values in the repository (tracked and untracked, not ignored) and, optionally, in a built APK.
#   scripts/check-secrets.sh              scan the repository
#   scripts/check-secrets.sh path/app.apk also scan the APK's files
# Prints only file names and line numbers, never the matched text, so a hit does not leak the secret again.
# Run before every commit and every release build (ARCHITECTURE.md §10).
set -euo pipefail

cd "$(dirname "$0")/.."

# Extended regular expressions for things that must never be committed or shipped.
patterns=(
  'CG-[A-Za-z0-9]{20,}'                                   # CoinGecko API key
  'x[-_]cg[-_](pro|demo)[-_]api[-_]key[=:][[:space:]]*[A-Za-z0-9-]{16,}'
  'api-key=[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}'  # Helius-style RPC URL with a key
  '-----BEGIN [A-Z ]*PRIVATE KEY-----'                    # PEM private keys (Firebase service account)
  '"private_key"[[:space:]]*:'                            # service-account JSON
  'AIza[0-9A-Za-z_-]{35}'                                 # Google API key
  'gh[pousr]_[A-Za-z0-9]{36,}'                            # GitHub tokens
  'eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}'  # JWTs
  '(api|secret|token|password)[_-]?(key)?[[:space:]]*[=:][[:space:]]*["'"'"'][A-Za-z0-9/+_-]{24,}["'"'"']'
)
regex=$(IFS='|'; echo "${patterns[*]}")

found=0

scan_files() {
  # $@: files to scan
  local file line
  for file in "$@"; do
    [ -f "$file" ] || continue
    # -I skips binary files; -o with -n gives one line per hit; only the line number is printed.
    while IFS=: read -r line _; do
      echo "possible secret: $file:$line"
      found=1
    done < <(grep -I -n -o -E -e "$regex" "$file" 2>/dev/null || true)
  done
}

# Tracked files plus untracked files that git does not ignore. This script itself is skipped: it holds the patterns.
files=()
while IFS= read -r f; do
  files+=("$f")
done < <(git ls-files --cached --others --exclude-standard | grep -v -x 'scripts/check-secrets.sh')
scan_files "${files[@]}"

# Licensed content that must stay out of the public repository (D-026): the Hugeicons Pro icon data.
if git ls-files --cached --error-unmatch mobile/src/components/icon/icon-data.generated.ts >/dev/null 2>&1; then
  echo "licensed file tracked by git: mobile/src/components/icon/icon-data.generated.ts (Hugeicons Pro, D-026)"
  found=1
fi

if [ "${1:-}" != "" ]; then
  apk="$1"
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  unzip -q -o "$apk" -d "$tmp"
  # Text inside binaries (JS bundle, dex) is checked through `strings`.
  while IFS= read -r -d '' f; do
    if strings "$f" | grep -q -E -e "$regex"; then
      echo "possible secret in APK: ${f#"$tmp"/}"
      found=1
    fi
  done < <(find "$tmp" -type f -print0)
fi

if [ "$found" -ne 0 ]; then
  echo "check-secrets: FAILED — remove the value and keep it only in Worker secrets." >&2
  exit 1
fi
echo "check-secrets: nothing found."
