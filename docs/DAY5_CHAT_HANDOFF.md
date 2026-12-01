# Day 5 — chat decision and synthetic safety test

The product owner wants accepted-connections-only real-user chat. They confirmed the earlier pilot audience remains **13–19**, rather than changing it to 17–20, and selected a conservative policy separating minors from adults in future 1:1 chat until safeguarding review decides otherwise. They will provide staffed safety-model details. These are product directions, not evidence of school, legal or safeguarding approval. Real-user chat remains disabled until a reviewed staffed safety model and tested server authorization exist. Stranger DMs remain prohibited. The name `real_user_chat_enabled` is reserved for a future server-side gate defaulting off; it is not implemented. Trusted age eligibility and cross-age separation are not implemented or tested.

The existing runtime uses `DisabledChatRepository` outside synthetic demo mode. The demo requires the synthetic session and accepted fixture connection; it has no Supabase message table, real-time channel or remote chat service. `DAY13_CHAT_NOTIFICATIONS.md` and `REFERENCES.md` document earlier targeted source review; no source code or dependency was imported in this slice.

This slice adds a fixture test that opens a thread, blocks its peer and checks subsequent read, mark-read and send denial, while checking console log/warn/error calls do not contain a synthetic message sentinel. It exercises sequential local operations, not concurrent revocation or a remote subscription. Existing tests cover disabled adapters and synthetic duplicate retries. No claim is made about production logging, encryption, safety response, or Realtime behavior.

## Validation

- Targeted chat repositories and UI: **3 suites / 15 tests passed**.
- `npm run check`: typecheck and lint passed; **44 suites / 239 tests passed**.
- `git diff --check`: passed. No migrations or functions changed. Database, Realtime and Android tests were not run; Docker is unavailable and no chat server exists.
- Uncommitted feed paging work from the prior turn was preserved and included in the full check.

## Next safe task

Obtain school/legal/safeguarding approval for a staffed model and implement authoritative account eligibility first. Then design and test server-side accepted-connection membership and bidirectional block checks on each operation, private Realtime authorization/revocation, rate limits and idempotency. Only consider turning on a server-side gate after those tests and reviews pass.
