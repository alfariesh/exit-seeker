#!/usr/bin/env bash
# Creates Exit's release signing key, once, outside the repository (ARCHITECTURE.md §11, Phase 6.1).
# The owner runs this in their own terminal: keytool asks for the password, and Claude never sees it.
#
#   scripts/create-release-key.sh
#
# It writes:
#   ~/keys/exit-release.jks           the keystore (PKCS12; back it up — an update must be signed with this key)
#   ~/.gradle/gradle.properties       EXIT_RELEASE_* lines read by mobile/plugins/with-release-signing.js
#                                     (file mode 600; outside every repository)
set -euo pipefail

KEYSTORE="$HOME/keys/exit-release.jks"
ALIAS="exit-release"
PROPS="$HOME/.gradle/gradle.properties"

# shellcheck source=scripts/env.sh
source "$(dirname "$0")/env.sh"

if [ -e "$KEYSTORE" ]; then
  echo "A release key already exists at $KEYSTORE. Nothing was changed." >&2
  echo "Never replace it: an update to the app must be signed with the same key." >&2
  exit 1
fi

mkdir -p "$HOME/keys" "$HOME/.gradle"
chmod 700 "$HOME/keys"

echo "Step 1 of 2: choose the keystore password (at least 6 characters). keytool asks for it twice."
keytool -genkeypair -storetype PKCS12 -keystore "$KEYSTORE" -alias "$ALIAS" \
  -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Exit, O=Exit"
chmod 600 "$KEYSTORE"

echo
echo "Step 2 of 2: type the same password once more, so the build can use it (nothing is shown while you type)."
read -r -s -p "Password: " EXIT_RELEASE_PW
echo
export EXIT_RELEASE_PW
if ! keytool -list -keystore "$KEYSTORE" -storepass:env EXIT_RELEASE_PW -alias "$ALIAS" > /dev/null 2>&1; then
  # Nothing has signed anything yet, so starting over is safe; keep no key whose password we cannot store.
  rm -f "$KEYSTORE"
  echo "That password does not open the new keystore. The new key was removed; run the script again." >&2
  exit 1
fi

# In a .properties file a backslash starts an escape; double it so the password reaches Gradle unchanged.
ESCAPED_PW="${EXIT_RELEASE_PW//\\/\\\\}"
touch "$PROPS"
chmod 600 "$PROPS"
TMP="$(mktemp)"
grep -v '^EXIT_RELEASE_' "$PROPS" > "$TMP" || true
{
  cat "$TMP"
  echo "EXIT_RELEASE_STORE_FILE=$KEYSTORE"
  echo "EXIT_RELEASE_KEY_ALIAS=$ALIAS"
  echo "EXIT_RELEASE_STORE_PASSWORD=$ESCAPED_PW"
  echo "EXIT_RELEASE_KEY_PASSWORD=$ESCAPED_PW"
} > "$PROPS"
rm -f "$TMP"
unset EXIT_RELEASE_PW ESCAPED_PW

echo
echo "Done. The key is at $KEYSTORE and the build settings are in $PROPS."
echo "Now back up $KEYSTORE and the password somewhere safe (a password manager that stores files is best)."
