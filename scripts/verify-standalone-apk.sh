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
# `sb_secret_` (see apps/mobile/src/auth/config.ts, `key.startsWith('sb_secret_')`).
# That is a prefix check, not a credential, so secret keys are matched with a
# realistic token length after the prefix instead of the bare prefix itself.
FORBIDDEN_PATTERNS=(
  'sb_secret_[A-Za-z0-9_-]{8,}' # Supabase secret API keys (prefix + token)
  'service_role'                # Supabase service-role JWT claim / key segment
  'SUPABASE_SERVICE_ROLE_KEY'   # any unversioned service-role env name
  'sb_service_[A-Za-z0-9_-]{8,}' # alternative service key prefix + token
  'PRIVATE KEY'                 # PEM private key material
  'postgres://'                 # connection strings with embedded credentials
  'postgresql://'
)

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
  if grep -aRiE -e "$pattern" "$WORK_DIR" >/tmp/verify-apk-matches.$$ 2>/dev/null; then
    if [[ -s /tmp/verify-apk-matches.$$ ]]; then
      echo "::error::Forbidden pattern '${pattern}' found in the APK:"
      cut -c1-200 /tmp/verify-apk-matches.$$
      fail=1
    fi
  fi
  rm -f /tmp/verify-apk-matches.$$
done

echo "==> Scanning raw APK byte ranges for leaked credentials (covers compressed edge cases)"
if command -v strings >/dev/null 2>&1; then
  for pattern in "${FORBIDDEN_PATTERNS[@]}"; do
    if strings "$APK_PATH" | grep -iE -- "$pattern" >/tmp/verify-apk-strings.$$ 2>/dev/null; then
      if [[ -s /tmp/verify-apk-strings.$$ ]]; then
        echo "::error::Forbidden pattern '${pattern}' visible in raw APK strings:"
        cut -c1-200 /tmp/verify-apk-strings.$$
        fail=1
      fi
    fi
    rm -f /tmp/verify-apk-strings.$$
  done
else
  echo "warning: 'strings' not available; relying on extraction scan only"
fi

if [[ "$fail" -ne 0 ]]; then
  echo "==> STANDALONE APK SECURITY CHECK: FAILED"
  exit 1
fi
echo "==> STANDALONE APK SECURITY CHECK: PASSED (dex + bundle embedded, zero secret patterns found)"
