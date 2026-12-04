#!/usr/bin/env python3
"""Small, fail-closed tracked-file credential pattern scan. Never prints matches."""
import base64
import json
import pathlib
import re
import subprocess
import sys

root = pathlib.Path(__file__).resolve().parent.parent
paths = subprocess.check_output(['git', 'ls-files', '-z'], cwd=root).split(b'\0')
patterns = {
    'private key': re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----'),
    'Supabase secret key': re.compile(rb'sb_secret_[A-Za-z0-9_-]{20,}'),
    'AWS access key': re.compile(rb'AKIA[0-9A-Z]{16}'),
}
jwt = re.compile(rb'eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}')
findings = []
for raw in paths:
    if not raw:
        continue
    path = root / pathlib.Path(raw.decode('utf-8', errors='surrogateescape'))
    if not path.is_file():
        continue
    data = path.read_bytes()
    if b'\0' in data:
        continue  # Binary files and git history require separate scanners.
    for label, pattern in patterns.items():
        for match in pattern.finditer(data):
            # Documented Hermes string-table adjacency, not an API key.
            if label == 'Supabase secret key' and match.group() == b'sb_secret__fbBatchedBridgeConfig':
                continue
            findings.append((str(path.relative_to(root)), label))
            break
    for match in jwt.finditer(data):
        try:
            part = match.group().split(b'.')[1]
            claims = json.loads(base64.urlsafe_b64decode(part + b'=' * (-len(part) % 4)))
            if isinstance(claims, dict) and claims.get('role') == 'service_role':
                findings.append((str(path.relative_to(root)), 'service-role JWT'))
                break
        except (ValueError, UnicodeError):
            continue
if findings:
    for path, label in findings:
        print(f'Potential {label} in {path}; value withheld.', file=sys.stderr)
    sys.exit(1)
print('Tracked text pattern scan passed. Binary files, history, deployed artifacts and unknown secret formats are not covered.')
