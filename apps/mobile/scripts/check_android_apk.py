#!/usr/bin/env python3
"""Check a release APK is standalone and contains no known private credentials."""

from __future__ import annotations

import argparse
import base64
import binascii
import re
import sys
import zipfile
from pathlib import Path

EXPECTED_ABIS = {"arm64-v8a", "armeabi-v7a"}
REQUIRED_BUNDLE = "assets/index.android.bundle"

CREDENTIAL_PATTERNS = (
    (
        "Supabase secret key",
        re.compile(rb"\bsb_secret_[A-Za-z0-9_-]{8,}\b"),
    ),
    (
        "service-role key assignment",
        re.compile(
            rb"\b(?:SUPABASE[_-])?SERVICE[_-]ROLE(?:[_-]KEY)?\b"
            rb"\s*[:=]\s*['\"]?[A-Za-z0-9._=/+-]{12,}",
            re.IGNORECASE,
        ),
    ),
    (
        "private-key PEM block",
        re.compile(
            rb"-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----",
            re.IGNORECASE,
        ),
    ),
    (
        "AWS access-key ID",
        re.compile(rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b"),
    ),
    (
        "GitHub access token",
        re.compile(rb"\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b"),
    ),
)
JWT_PATTERN = re.compile(
    rb"(?<![A-Za-z0-9_-])(eyJ[A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+={0,2})(?![A-Za-z0-9_-])"
)
SERVICE_ROLE_CLAIM = re.compile(rb"[\"']role[\"']\s*:\s*[\"']service_role[\"']", re.IGNORECASE)


def inspect_apk(apk_path: Path) -> list[str]:
    issues: list[str] = []

    try:
        with zipfile.ZipFile(apk_path) as apk:
            files = {entry.filename: entry for entry in apk.infolist() if not entry.is_dir()}
            if "classes.dex" not in files:
                issues.append("missing root-level classes.dex")
            elif files["classes.dex"].file_size < 8 or apk.read("classes.dex")[:4] != b"dex\n":
                issues.append("classes.dex is empty or does not have a DEX header")

            if REQUIRED_BUNDLE not in files:
                issues.append(f"missing standalone Metro bundle ({REQUIRED_BUNDLE})")
            elif files[REQUIRED_BUNDLE].file_size == 0:
                issues.append(f"standalone Metro bundle is empty ({REQUIRED_BUNDLE})")

            abis = {
                name.split("/", 2)[1]
                for name in files
                if name.startswith("lib/") and len(name.split("/", 2)) == 3
            }
            if not abis:
                issues.append("no native ABI libraries found in the APK")
            unexpected_abis = abis - EXPECTED_ABIS
            if unexpected_abis:
                issues.append(
                    "unexpected native ABI(s): " + ", ".join(sorted(unexpected_abis))
                )

            for name in files:
                data = apk.read(name)
                for label, pattern in CREDENTIAL_PATTERNS:
                    if pattern.search(data):
                        issues.append(f"{label} detected in {name}")
                        break

                for match in JWT_PATTERN.finditer(data):
                    payload_part = match.group(2)
                    try:
                        payload = base64.urlsafe_b64decode(
                            payload_part + b"=" * (-len(payload_part) % 4)
                        )
                    except (binascii.Error, ValueError):
                        continue
                    if SERVICE_ROLE_CLAIM.search(payload):
                        issues.append(f"service-role JWT detected in {name}")
                        break
    except (OSError, zipfile.BadZipFile, RuntimeError) as error:
        issues.append(f"could not read APK: {error}")

    return issues


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path, help="path to the APK to verify")
    args = parser.parse_args()

    if not args.apk.is_file():
        print(f"APK not found: {args.apk}", file=sys.stderr)
        return 2

    issues = inspect_apk(args.apk)
    if issues:
        print("APK security check failed:", file=sys.stderr)
        for issue in issues:
            print(f"- {issue}", file=sys.stderr)
        return 1

    print(
        f"APK security check passed: standalone bundle, DEX, and allowed ABIs "
        f"({', '.join(sorted(EXPECTED_ABIS))}); no known private credentials detected."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
