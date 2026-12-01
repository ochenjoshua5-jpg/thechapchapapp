# ChapChap — Day 2 & Discovery Authorization Human Sign-Off

**Product:** ChapChap — school community pilot for Naalya Schools (Bweyogerere, Namugongo, Lugazi).
**Branch:** `arena/488d9fcf-thechapchapapp`
**Date:** 2026-12-01
**Status:** Provisional — pending Ugandan legal counsel review before any real student data is collected.

---

## 1. Ordered signup states (email-first, zero-cost)

| State | What happens | Auth method |
|-------|--------------|-------------|
| 1. Welcome / splash | Session resume check; existing session routes to tabs | — |
| 2. Auth method picker | User chooses **Email** (phone/SMS disabled in pilot) | — |
| 3. Email entry | User enters email; format validated client-side | Email + **password** |
| 4. Password creation | User sets password (min 8 chars); confirm | Email + password |
| 5. Campus selection | User picks Bweyogerere / Namugongo / Lugazi | — |
| 6. Age + consent gate | User confirms age band (13–19) and accepts Terms + consent v1.0 | — |
| 7. Profile setup | Display name, optional bio, interests, privacy defaults | — |
| 8. Completion | "Welcome to ChapChap" → tabs unlocked | Session active |

**Email method: Email + password** (zero-cost via Supabase Auth, no external SMTP/OTP provider). Phone OTP is deferred to a later phase.

> Approved by product owner: ____________________  Date: ___________

---

## 2. Consent owner, text, version, withdrawal

**Consent owner:** The product owner / school authority operating ChapChap (e.g., Naalya Schools administration). **Not** the AI agent, not a student.

**Consent version:** `chapchap-onboarding-notice-v1` (effective 2026-12-01). Stored as `consent_version` and `consent_accepted_at` in `public.profiles`; enforced by the `save_my_onboarding_step` security-definer RPC.

**Draft consent text (structure — complete the placeholders with counsel):**

```
ChapChap Onboarding Notice v1.0 (effective 2026-12-01)
- I am at least 13 years old and attend a participating school.
- I agree to the Terms of Service and Privacy Policy.
- I understand my display name, interests, and campus may be shown to other students at my school.
- My phone number, exact date of birth, and admission number are NOT shown to other users.
- I can withdraw consent and delete my account at any time in Settings.
```

**Withdrawal requirements:**
- "Withdraw consent" button in Settings → sets `consent_state = 'pending'`, clears `consent_version`, records `withdrawn_at`
- Withdrawn users cannot create posts, reactions, or Discover interactions until re-consenting
- Account deletion (`delete_my_account()` Edge Function) removes profile and authored UGC; safety-evidence records (reports, moderation actions) may be retained per counsel's retention rule

> Approved by product owner: ____________________  Date: ___________
> Reviewed by counsel (Uganda DPOA 2019): ____________________  Date: ___________

---

## 3. School verification and campus-assignment process

**Who issues challenges:** Designated school staff per campus issue verification codes (printed code, school email domain, or admin-generated token). **Not** the AI agent.

**Campus assignment:** During signup (state 5), the user selects a campus and optionally submits a school-issued code. The `verify-school-membership` Edge Function validates the code server-side and returns only `verified` / `pending` / `rejected`.

**Who checks challenges:** The backend only — the Edge Function derives identity from the bearer token, looks up the campus by code, validates the challenge, and updates `profiles.campus_id` and `verification_status` server-side. The client never sets these fields.

**What is never returned:** The roster, submitted ID, admission number, or any other student's data.

**Self-verification is prohibited:** RLS and the `verification_challenges_no_client_write` policy block direct client writes. Campus and verified status are server-controlled.

> Approved by product owner: ____________________  Date: ___________
> School staff contact (verification issuer): ____________________

---

## 4. Sensitive fields retained privately

| Field | Retained privately? | Purpose | Authorized access | Retention / deletion |
|-------|---------------------|---------|-------------------|----------------------|
| Exact date of birth | **No** | — | — | — |
| Phone number | **No** (not collected in email-first pilot) | — | — | — |
| Student / admission number | **Yes, restricted** | School verification linkage | Server-only verification function; never queryable by other users | Retained only while account active; deleted on account deletion |
| Guardian contact | **Only if legally required** (Uganda DPOA 2019 children's data) | Parental consent where counsel requires | Server-only, restricted | Per counsel's retention rule; deleted on deletion unless safety-evidence exception applies |
| Verification evidence (ID, code) | **Yes, restricted** | Proof of school membership | Server-only Edge Function; never exposed to client | Retain minimum needed; deleted after verification completes unless counsel requires otherwise |
| Display name, interests, campus | **Yes** | Community experience | Other users (campus-limited for interests) | Deleted on account deletion |

**Default deletion rule:** `delete_my_account()` purges all profile and user-owned UGC. Safety-evidence records (reports, moderation actions) may be retained for a counsel-defined period if required by law — documented, not hidden.

> Approved by product owner: ____________________  Date: ___________

---

## 5. Discovery authorization tests — status

**File:** `supabase/tests/database/day7_discovery_authorization.test.sql` (already present)
**New consent test:** `supabase/tests/database/day2_consent_authorization.test.sql` (added this session)

Tests cover:
- Anonymous users denied access to profiles, interest_groups, group_memberships, discovery
- Authenticated users read only their own profile row
- Direct client writes to blocks and memberships are denied (42501)
- Discovery returns only approved, non-blocked, non-suspended, visible groups
- Pagination is duplicate-safe and cursor-bound to campus
- DTO contains only allow-listed fields (no DOB, phone, student ID, location, romantic/attractiveness fields)
- **New:** Consent boundary — non-consented users cannot bypass consent via direct table writes; stale consent versions are detected; verified/pending/rejected statuses are server-controlled

**Test execution:** Requires a running local Supabase/Postgres stack (`npx supabase test db`). Not executable in this sandbox because Docker/Podman is absent. Tests are committed and ready to run when a container runtime is available.

> QA sign-off: ____________________  Date: ___________

---

## 6. Implementation artifacts added this session

| Artifact | Path | Purpose |
|----------|------|---------|
| School verification Edge Function | `supabase/functions/verify-school-membership/index.ts` | Server-only campus/code validation; returns only status |
| Verification challenges migration | `supabase/migrations/20261201000100_day2_school_verification_challenges.sql` | `campuses` + `verification_challenges` tables with RLS |
| Consent authorization test | `supabase/tests/database/day2_consent_authorization.test.sql` | pgTAP tests for consent boundary and server-authoritative fields |
| Client consent boundary library | `apps/mobile/src/lib/consent.ts` | Client gating mirroring server-enforced `CONSENT_VERSION` |

**Already present in repo (verified):**
- `save_my_onboarding_step` security-definer RPC (server-enforced consent + campus)
- `get_my_onboarding_state` security-definer RPC
- `discover_community` filtered discovery RPC
- `private.product_feature_gates` (dating/swipe/match disabled for teen mode)
- RLS on profiles, interest_groups, group_memberships, user_blocks, campuses
- Day 7+ discovery authorization tests

---

## 7. Pre-flight gate before any real-student use

- [ ] Migrations apply cleanly on a fresh database
- [ ] RLS enabled on profiles, consent tables, verification_challenges, campuses
- [ ] Anonymous role has no SELECT on profiles or consent tables
- [ ] Client cannot update `campus_id`, `verification_status`, or `consent_version`
- [ ] `verify-school-membership` returns only `verified` / `pending` / `rejected`
- [ ] Discovery excludes blocked users, inactive campuses, rejected profiles
- [ ] Consent check blocks UGC until `consent_version = current` and not withdrawn
- [ ] All authorization tests pass (when Postgres stack is available)
- [ ] No service-role/secret key in the Expo client bundle
- [ ] Ugandan counsel has reviewed consent text, age-gate, and retention schedule

**Public release remains blocked** until Ugandan counsel + Google Play/App Store policy review pass. This sign-off covers engineering implementation of Day 2 server-authoritative membership and consent boundary only.

> Final engineering sign-off: ____________________  Date: ___________
