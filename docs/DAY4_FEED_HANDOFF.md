# Day 4 — Home feed handoff

Status: **partial; synthetic prototype only**. The requested first-week scope is text and polls; photos require private Storage, signed reads, operational moderation and authorization tests. Video, music, disappearing media, stories and story replies remain unavailable. No new media implementation was added.

## Changes in this slice

- Fixed the feed UI's duplicate-ID handling on initial/refresh pages and across/within later pages, after checking every item is approved. Added component regression tests.
- Existing Day 9/10 code already contains text/poll UI and local-Supabase RPCs; see `DAY9_UGC.md`, `DAY10_FEED.md` and `API_CONTRACTS.md` for their exact contract and historical reference-image and upstream reviews. No upstream code or dependency was added here.
- No migrations or functions were changed. Client deduplication and approved-only rendering are defense in depth, not server authorization or snapshot pagination guarantees.

## Validation

- `npm test -- --runTestsByPath src/components/feed/__tests__/FeedScreen.test.tsx`: exit 0, **1 suite / 11 tests passed**.
- `npm run check`: exit 0, typecheck and ESLint passed; **44 suites / 236 tests passed**. Existing Discover VirtualizedList React `act(...)` warning appeared.
- `git diff --check`: exit 0.
- Supabase RLS and Storage tests: **not run**. Docker and Podman are absent, and no Storage bucket exists. Historical CI evidence is not a test of this slice or of the proposed production safety controls.
- Android and manual visual comparison: **not performed** in this slice.

## Gates and risks

Existing RPCs derive identity from the session, create pending content, and filter approved same-campus feed data in the checked-in SQL. They use the prototype consent and user-selectable campus, not authoritative school verification/guardian permission. No staffed moderation or reviewed adult management is present. Do not use with real students or expose freeform content as a live pilot. Owner edit/delete and private media Storage/signed reads are not implemented; no media access safety claim is made. Backend idempotency and RLS have not been re-executed in this environment. Day 3 follow-up changes that were already uncommitted were preserved.

## Next smallest safe task

Implement and execute allow/deny tests for the authoritative Day 2 membership and consent boundary before enabling any real-user UGC; then review moderation staffing and safety controls. Run the existing database suite on a full local Supabase stack. Do not add uploads until private media and signed-access tests are available.
