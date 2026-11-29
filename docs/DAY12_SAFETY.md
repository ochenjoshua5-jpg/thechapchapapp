# Day 12 — Safety Centre, reports, and blocks

Status: implementation is present on the Day 12 branch, but **public launch remains blocked** until a named safety-operations owner, staffed review coverage, and a child-safety contact are configured and verified. This build makes no response-time promise and is not an emergency service. No moderator identity is provisioned by the migration.

## Shipped scope

- `supabase/migrations/20261129000800_day12_safety_centre.sql` adds private report evidence, explicit moderator assignments, a rate-event ledger, and an append-only safety audit. Direct client access to report, moderator, audit, rate-limit, and internal safety tables/functions is revoked.
- Authenticated users can use narrowly scoped RPCs to submit a report, optionally block its person, block/unblock a person, check whether a visible group has a blockable creator, and read their own report-status/block-list projection. Server-side validation derives the actor from `auth.uid()`, checks eligible profile/target scope, uses bounded categories/details, and applies per-account rate limits.
- Reporter status never includes the reported target, evidence, reporter ID, or moderator note. Only a user explicitly assigned a moderator role through the trusted service-role path can read queue evidence or resolve a report. The migration creates no moderator assignment or review-time SLA.
- Moderator actions support dismiss, remove reported post/group content, or suspend an eligible reported account. Content/profile transitions write audit events; report evidence is not copied into the audit metadata. No moderator console or staffed operating process is provisioned here.
- Blocks are private and bidirectional for Discover, the campus Feed, and Mukwanos/connection eligibility. Existing pending/accepted connection rows are rejected when blocked, stored retry results are invalidated, stale feed cursors/interactions remain guarded, and unblocking does not revive cleared connections. At the Day 12 checkpoint Chat was a placeholder with no endpoint; Day 13 later added a synthetic-demo-only repository that rechecks the demo block set on every operation. Real/local-Supabase Chat remains disabled; see `docs/DAY13_CHAT_NOTIFICATIONS.md`.
- `apps/mobile/src/safety/` provides demo, local-Supabase RPC, and unavailable adapters. Demo reports/blocks stay on the current device and never reach another user or a moderator. The Supabase adapter accepts only explicit RPCs and projects only allowed reporter-visible fields.
- `apps/mobile/src/components/safety/` supplies the report sheet, optional block control, block confirmation, and private Safety Centre status/block management. Settings links to the Safety Centre; at the Day 12 checkpoint the Chats placeholder also offered a link. Day 13 replaces that placeholder with the separately gated demo-only chat screen. Discover groups, Feed posts, and Mukwanos rows expose report/block actions where a person can be resolved. Platform-curated groups remain reportable but do not invent a person to block.

## Privacy and release gates

- No child-safety contact, emergency-response flow, staffed review shift, named moderator, or review-time target is configured. Do not imply otherwise in copy, marketing, support, or launch materials.
- The user-facing report screen explicitly says that the build has no staffed review schedule, promises no response time, and is not an emergency service. Demo mode labels local-only storage.
- Moderator assignment is a trusted service-role operation. Keep that key server-only; never expose it in the mobile app. A real operator must provision and revoke named reviewers out-of-band and must establish documented access, retention, escalation, and response policies before public use.
- Report status is private, but this prototype does not define evidence-retention/deletion periods or a staffed incident response. The safety tables are not a production case-management system.
- Day 13 adds bidirectional block checks only to the synthetic local-demo Chat fixture. Existing blocks still do not authorize a real-user Chat backend. A future server implementation must recheck blocks in membership, read, send, and any notification path before enabling it.

## Validation

- `cd apps/mobile && npm run check`: **pass** — TypeScript, ESLint, 36 Jest suites / 199 tests, including report submission, block confirmation/retry, Safety Centre unblock/status privacy, demo block propagation, and Supabase DTO/validation behavior.
- `cd apps/mobile && npx expo export --platform web`: **pass** — the new `/profile/safety` route is present in the export. This is a local bundle check, not a mobile-store build.
- `supabase/tests/database/day12_safety_centre_authorization.test.sql`: **80/80 assertions passed** in a disposable PGlite replay of migrations 001–008 with mocked Supabase Auth roles and lightweight pgTAP-compatible shims. The suite covers access denial, reporter/moderator projections, report validation/rate limits, block propagation and stale cursors/interactions, connection cleanup/retry invalidation, group removal, account suspension, and audit events.
- The full committed database test set passed **329/329 assertions** in the same PGlite harness. PGlite and the shims exercise SQL behavior but are **not** native Supabase/Postgres or the pgTAP extension. `supabase db reset` / `supabase test db` against the full local Supabase stack remain required before release.
- No real student data was used. No production, school-authorization, legal-compliance, or safeguarding-readiness claim is implied.

## Focused source review

Day 12 patterns were informed by exact public source excerpts from Mastodon (report parameter allow-lists and privileged admin actions), Discourse (review queue validation/visibility), NodeBB (flagging and reusable block checks), Lemmy (report validation and moderator resolution), Misskey (moderation actions/logging), Pixelfed (report object/participant checks), Bluesky Ozone (role-gated moderator actions), Matrix Mjolnir (private moderator coordination), ROOST Osprey (human review of ambiguous cases), and ROOST Coop (reviewer assignment). This was a focused pattern review, not a verified ranking or complete security/licensing audit. No upstream code or dependency was copied or added. See `docs/REFERENCES.md` for source paths and limits.
