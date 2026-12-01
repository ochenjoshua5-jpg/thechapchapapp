# Day 3 — Discover handoff

Status: **partial, synthetic prototype only**. The existing group-only Discover UI and RPC predate this slice; this work fixes duplicate group IDs on the first rendered page and adds a regression test. Later pages already suppress duplicates. This defensive UI behavior does not replace backend authorization or ensure a snapshot when content changes between pages.

## Existing behavior and boundaries

The current DTO contains only `id`, `kind`, `campusSlug`, `title`, `summary`, and `interestSlugs`. It excludes person details, DOB, phone, admission number, exact location, online status, counts and ranking scores. Filtering uses selected campus and interest; ordering is normalized title then ID, not the proposed diversity/shared-interest ranking. Bundled artwork has a fallback; no private-media service or signed reads were added. See `DAY7_DISCOVERY.md` and `DAY8_DISCOVERY.md` for earlier reference-image and repository reviews, UI behavior and historical coverage. No upstream code or dependency was added in this slice.

Existing SQL filters approved groups, author visibility/account state and bidirectional user blocks before paging. This slice did not modify or execute SQL. It does not implement a suspended-campus model, a general report-exclusion policy, or the Day 2 authoritative consent/membership eligibility system. Real users must not be onboarded to this backend. No person-card swipe or romantic action was added; a full live endpoint audit was not performed.

## Validation

- `npm run check`: exit 0, TypeScript and ESLint passed; Jest **44 suites, 233 tests passed**, 0 snapshots. Discover tests emitted React VirtualizedList `act(...)` warnings.
- `git diff --check`: exit 0.
- Database tests: **not run**; Docker and Podman are absent. Existing historical CI results do not establish the requested new suspended-campus/report/eligibility cases.
- Android device/emulator and browser interaction: not tested in this slice. Existing tests run under Jest, not Android.

## Next smallest safe task

Implement the Day 2 authoritative membership and permission boundary first, then define campus suspension and report handling with school/safeguarding input. Add server-side pre-pagination filtering and signed-out/blocked/private/suspended/report allow-and-deny tests, and execute the migrations and pgTAP suite on a local Supabase stack before real-user use. Keep membership counts and remote media deferred until their privacy and authorization rules are reviewed.
