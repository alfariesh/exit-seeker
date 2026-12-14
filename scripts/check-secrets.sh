#!/usr/bin/env bash
# Looks for secret values in the repository (tracked and untracked, not ignored) and, optionally, in a built APK.
#   scripts/check-secrets.sh              scan the repository
#   scripts/check-secrets.sh path/app.apk also scan the APK's files
# Prints only file names and line numbers, never the matched text, so a hit does not leak the secret again.
# Run before every commit and every release build (ARCHITECTURE.md §10).
set -euo pipefail

# Resolve the APK path before changing directory, so a relative path works too.
apk_arg="${1:-}"
if [ "$apk_arg" != "" ]; then
  apk_arg="$(cd "$(dirname "$apk_arg")" && pwd)/$(basename "$apk_arg")"
fi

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

if [ "$apk_arg" != "" ]; then
  apk="$apk_arg"
  # Each entry is read straight from the archive. Extracting to disk would merge entries whose names differ only in
  # case (res/-k.xml, res/-K.xml) on the Mac's file system, and the overwritten ones would never be searched.
  # Binaries (JS bundle, dex, resources) are searched byte for byte; macOS `strings` skips files that look like
  # Mach-O (DebugProbesKt.bin) with an error, which would hide a hit.
  #
  # One value is allowed: the Firebase client API key from mobile/google-services.json. The google-services Gradle
  # plugin writes it into resources.arsc, FCM needs it on the phone, and Firebase documents it as public (it names
  # the project; it grants nothing — ARCHITECTURE.md §2 and §4). Only that exact value passes; any other match fails.
  firebase_client_key=""
  if [ -f mobile/google-services.json ]; then
    firebase_client_key=$(grep -o -E 'AIza[0-9A-Za-z_-]{35}' mobile/google-services.json | head -1 || true)
  fi
  while IFS= read -r entry; do
    case "$entry" in */) continue ;; esac
    hits=$(unzip -p "$apk" "$entry" | LC_ALL=C grep -a -o -E -e "$regex" | sort -u || true)
    if [ -n "$firebase_client_key" ]; then
      hits=$(printf '%s\n' "$hits" | grep -v -x -F -e "$firebase_client_key" || true)
    fi
    if [ -n "$hits" ]; then
      echo "possible secret in APK: $entry"
      found=1
    fi
  done < <(unzip -Z1 "$apk")
fi

if [ "$found" -ne 0 ]; then
  echo "check-secrets: FAILED — remove the value and keep it only in Worker secrets." >&2
  exit 1
fi
echo "check-secrets: nothing found."
