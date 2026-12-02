#!/usr/bin/env bash
#
# Post-build verification for the standalone ChapChap preview APK.
#
# Asserts that:
#   1. The APK is a readable ZIP with at least one classes*.dex and assets/index.android.bundle
#      (i.e. the Hermes JavaScript bundle is embedded for offline standalone use — no Metro needed).
#   2. No secret/service-credential material is present anywhere in the extracted APK
#      (embedded Hermes bytecode, dex files, resources, manifest-adjacent strings).
#
# Usage: scripts/verify-standalone-apk.sh <path-to-apk>
set -euo pipefail

APK_PATH="${1:-}"
if [[ -z "$APK_PATH" ]]; then
  echo "usage: $0 <path-to-apk>" >&2
  exit 64
fi
if [[ ! -f "$APK_PATH" ]]; then
  echo "::error::APK not found at ${APK_PATH}"
  exit 1
fi

# Patterns that must never appear in a client-shipped preview build.
# (EXPO_PUBLIC_* values are public by design; anything matching these is a leak.)
# NOTE: the app's own key-rejection validation code embeds the bare literal
# `sb_secret_` (see apps/mobile/src/auth/config.ts, `key.startsWith('sb_secret_')`),
# and Hermes stores it adjacent to an RN-internal string in the string table.
# That is validation code, not a credential; known-safe adjacencies are
# allow-listed below and every other match fails the build.
FORBIDDEN_PATTERNS=(
  'sb_secret_[A-Za-z0-9_-]{8,}' # Supabase secret API keys (prefix + token)
  'service_role'                # Supabase service-role JWT claim / key value
  'SUPABASE_SERVICE_ROLE_KEY'   # any unversioned service-role env name
  'sb_service_[A-Za-z0-9_-]{8,}' # alternative service key prefix + token
  'PRIVATE KEY'                 # PEM private key material
  'postgres://'                 # connection strings with embedded credentials
  'postgresql://'
)

# Known-safe bytecode adjacencies. Hermes stores the code literal
# `sb_secret_` (the app's own key-rejection prefix check) directly against the
# React Native internal string `__fbBatchedBridgeConfig is not set...` in the
# bundle's string table, producing `sb_secret__fbBatchedBridgeConfig`. That is
# scanner noise, not a credential. Matches consisting solely of these
# adjacencies are ignored; any OTHER material fails the build.
SAFE_BYTECODE_ADJACENCIES=(
  'sb_secret__fbBatchedBridgeConfig'
)

# Print exact matches of $1 that are NOT explained by the known-safe adjacencies.
# $2 = path to scan (directory or file). Uses -o so each token is evaluated in
# isolation, meaning a real key cannot hide inside a safe-adjacency line.
collect_forbidden_matches() {
  local pattern="$1" target="$2"
  local match stripped safe
  while IFS= read -r match; do
    [[ -z "$match" ]] && continue
    stripped="$match"
    for safe in "${SAFE_BYTECODE_ADJACENCIES[@]}"; do
      stripped="${stripped//$safe/}"
    done
    if [[ "$stripped" == "$match" ]]; then
      printf '%s\n' "$match"
      continue
    fi
    if printf '%s' "$stripped" | grep -qE -e "$pattern"; then
      printf '%s\n' "$match"
    fi
  done < <(grep -iaRhoE -e "$pattern" "$target" 2>/dev/null || true)
}

echo "==> APK: $(du -h "$APK_PATH" | cut -f1)  ($APK_PATH)"

echo "==> Listing APK entry points"
unzip -l "$APK_PATH" | sed -n '1,15p'
echo "    ... ($(unzip -l "$APK_PATH" | tail -1 | awk '{print $2}') entries total)"

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT
unzip -q "$APK_PATH" -d "$WORK_DIR"

fail=0

echo "==> Checking dex files are embedded"
if find "$WORK_DIR" -name 'classes*.dex' -print -quit | grep -q .; then
  find "$WORK_DIR" -name 'classes*.dex' -exec du -h {} \;
else
  echo "::error::No classes.dex found inside the APK"
  fail=1
fi

echo "==> Checking the Hermes JS bundle is embedded at assets/index.android.bundle"
if [[ -f "$WORK_DIR/assets/index.android.bundle" ]]; then
  du -h "$WORK_DIR/assets/index.android.bundle"
else
  echo "::error::assets/index.android.bundle missing — the APK is not a standalone Hermes build"
  fail=1
fi

echo "==> Scanning extracted APK for leaked credentials"
for pattern in "${FORBIDDEN_PATTERNS[@]}"; do
  matches="$(collect_forbidden_matches "$pattern" "$WORK_DIR")"
  if [[ -n "$matches" ]]; then
    # Never print matched credential material into CI logs.
    echo "::error::Forbidden pattern '${pattern}' found in the APK:"
    fail=1
  fi
done

echo "==> Scanning raw APK byte ranges for leaked credentials (covers compressed edge cases)"
if command -v strings >/dev/null 2>&1; then
  STRINGS_TMP="$(mktemp)"
  strings "$APK_PATH" > "$STRINGS_TMP" || true
  for pattern in "${FORBIDDEN_PATTERNS[@]}"; do
    matches="$(collect_forbidden_matches "$pattern" "$STRINGS_TMP")"
    if [[ -n "$matches" ]]; then
      # Never print matched credential material into CI logs.
      echo "::error::Forbidden pattern '${pattern}' visible in raw APK strings:"
      fail=1
    fi
  done
  rm -f "$STRINGS_TMP"
else
  echo "warning: 'strings' not available; relying on extraction scan only"
fi

if [[ "$fail" -ne 0 ]]; then
  echo "==> STANDALONE APK SECURITY CHECK: FAILED"
  exit 1
fi
echo "==> STANDALONE APK SECURITY CHECK: PASSED (dex + bundle embedded, zero secret patterns found)"
