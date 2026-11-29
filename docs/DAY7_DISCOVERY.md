# Day 7 — teen-safe campus and interest discovery

Status: implementation complete. The original Day 7 authorization checks passed 32 assertions in an ephemeral PGlite replay of migrations 001–005 with a minimal Auth stub and pgTAP-compatible shims (not native pgTAP or a full Supabase stack). The current regression file retains 32 assertions and was updated for Day 12: historical block rows are trusted fixtures, while direct client table writes are now denied and block mutations use the Safety Centre RPC.

## References reviewed

### Design images

- `discover.png` is a dark, person-centered swipe card: it shows a named 17-year-old, school/year, interests, shared-interest copy, Pass/Profile/Nkusiimye actions, and a heart action. That flow is not safe for this teen community slice and was intentionally **not** implemented.
- `dicover app.png` is another person-card/romantic-action treatment. Its heart/super action, compatibility framing, person profile, and swipe controls were intentionally excluded.
- `compass hub.png` contains a campus hub and an Interest Groups grid. The group-card/search/filter direction informed the Discover copy and card treatment. Campus/member counts, online status, and member rosters were not copied; the current cards show only campus, title, short summary, and catalogue interests.

The images were downloaded from the connected Google Drive solely for inspection and are not added to the repository.

### Product requirements / PRD boundary

The original `ChapChap PRD v3` source file was not located: searches by likely PRD/product-requirements filename and the asset folder did not return an original PRD. The accessible `THE FINAL PROMPT.txt` and local `CHAPCHAP_14_DAY_ZERO_COST_BUILD_PLAYBOOK.txt` / `CHAPCHAP_ONE_WEEK_BUILD_PLAYBOOK.md` contain the derived Day 7 requirements. Those available sections were reviewed: campus/group/interest discovery, filter-before-rank, stable cursor paging, synthetic offline fallback, no romantic person swiping for teens, and safe DTO/RLS tests. No unverified PRD field or behavior was invented. The original PRD remains a product-owner follow-up if exact wording or additional requirements must be reconciled.

### GitHub due diligence

`docs/REFERENCES.md` now records 20 relevant repositories with a 2026-11-29 UTC metadata/README snapshot, relevance, and adoption guardrails. This was a focused reference review, not a full source-code/security audit. Relevant guidance applied: keep the RPC and DTO narrow, enforce blocks/privacy in the backend, use pgTAP allow/deny assertions, prefer accessible UI behavior tests, and avoid new pagination/list dependencies until needed. No upstream code or dependency was added.

## Implemented behavior

- Added `interest_groups`, private `group_memberships`, and self-scoped `user_blocks`; added an active/suspended profile status. Group membership does not expose a roster/count and is not directly writable by the client.
- Added `discover_community(p_campus, p_interest, p_cursor, p_page_size)` and `BackendRepository.discoverCommunity(campus, interest, cursor, pageSize?)`.
- The server only returns approved groups. User-created groups also require an active, campus-visible owner whose campus matches the group. Groups are removed when either side of the viewer/owner relationship is blocked. Restricted/hidden and suspended owners and pending/hidden/rejected/removed groups are filtered before stable ordering and pagination.
- Results are ordered by `lower(trim(title))` using the `C` collation, then `id`. There is no popularity/engagement, age, attractiveness, or romantic score. The cursor binds the selected filters and last ordering key; invalid or mismatched cursors fail closed.
- The allow-listed `CommunityDiscoveryItem` contains exactly `id`, `kind: 'group'`, `campusSlug`, `title`, `summary`, and `interestSlugs`. The RPC does not return author IDs, profile campus, member counts, DOB, private contacts, school IDs, precise location, moderation fields, or romantic attributes. The Supabase repository projects the provider payload into the same allow-list even if unexpected keys are present.
- Discover UI now shows community groups only, one selected interest at a time, campus/interest filters, loading/empty/retry states, and keyset load-more. Duplicate IDs from a malformed/stale page are also suppressed in the UI. There is no romantic-action endpoint or person-card UI.
- Demo fixtures use the same safe group DTO/page shape, A–Z order, filters, and opaque cursor behavior as the repository contract. Demo data is synthetic/local only.

## Database/RLS coverage added

`supabase/tests/database/day7_discovery_authorization.test.sql` contains 32 pgTAP assertions for:

- anonymous denial on RPC, underlying group/membership tables, and private profiles;
- owner-only profile-campus and group-membership reads;
- own block insert and block-list privacy;
- group-table and membership-write denial to client roles;
- stable page order, cursor continuation, no duplicate IDs, and no cursor reuse across campus filters;
- selected-campus and interest filters;
- block filtering in both directions, hidden/restricted and suspended creators, and pending/hidden content;
- exact DTO key allow-list and sensitive-field absence.

## Validation and limitations

- `npm run check` (in `apps/mobile`): **pass** — TypeScript, ESLint, 25 Jest suites / 128 tests.
- `npx expo export --platform web` (in `apps/mobile`): **pass**.
- `npx --yes supabase@3.4.0 config validate`: **pass**.
- `pglast` parsed the new migration and pgTAP file (30 and 51 top-level statements). This checks outer SQL syntax only.
- Ephemeral PGlite harness applied migrations 001–005 and executed all 32 assertions in `day7_discovery_authorization.test.sql`; all 32 passed. The harness supplied small pgTAP-compatible assertion shims (not the pgTAP extension) and stubbed Supabase Auth roles/schema. It exercised the RLS policies and RPC in PGlite, but is **not** a full Supabase local-stack run.
- No `supabase`, `psql`, Docker, Podman, or `pg_prove` executable is installed in this workspace. Run `supabase test db` with the native pgTAP extension and a full local Supabase runtime as a follow-up before release. No real student data was used.

No production/store/legal readiness is implied.
