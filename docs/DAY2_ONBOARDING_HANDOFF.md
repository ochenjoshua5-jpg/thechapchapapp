# Day 2 onboarding — proposed contract and safety gap

Status: **partial; synthetic prototype only**. The supplied Day 2 specification is proposed, with legal and operational approval outstanding. Its consent text contains unresolved placeholders and is not an approved notice. Do not use it for real accounts or record prototype notice acceptance as parental permission.

## Decisions recorded

- Email/password is the proposed authentication method; no phone or email OTP. Email confirmation and recovery must not be claimed without actual provider configuration. This change did not alter Supabase Auth configuration.
- The proposed flow requires school-established age band and applicable guardian permission before collecting minor account information. It requires school approval, current permission, an active account and applicable safety controls before community access.
- A selected campus is a claim, not school approval. School personnel would issue campus-bound, single-use, expiring random challenges; trusted backend code would validate and consume a stored hash atomically. The current app has no such system.
- No exact DOB, student phone, admission number, guardian contact or raw verification document belongs in ChapChap. Proposed permission records and verification hashes need separate restricted handling and approved retention. No 30-day deletion target or other proposed retention period is promised as implemented.
- Student-created freeform content must remain disabled for real users until staffed moderation, safety reminders, reporting and applicable adult-management controls are implemented and reviewed. Synthetic demo behavior is not evidence of a real moderation operation.

## Existing implementation and blockers

The existing app has synthetic resumable onboarding, restricted visibility defaults and a pending-only verification field. Existing local-only email/password login and optional development signup are test facilities, not the requested prior-permission flow. Existing `profiles.campus_slug` is owner-editable through RPCs and is **not** a verified campus. Existing community RPCs do not require the proposed authoritative membership, parental permission and safety controls. A client-side gate cannot protect these endpoints. Do not deploy the existing backend to real users.

No consent receipt, trusted school issuance, verification challenge, membership access, guardian withdrawal or authoritative pending/rejected approval flow was added. Existing account deletion is not the proposed restricted-first workflow and does not establish the stated deletion target or safety exceptions. Those require a separate tested server-side implementation.

The initial notice, data controller, privacy contact, hosting and cross-border disclosures, school representatives, independent legal approval and operating processes remain unconfirmed. No real student data may be used. Docker and Podman are unavailable in this workspace; native Supabase reset and pgTAP tests were not run in this slice. Historical CI results for earlier code are documented in `APK_PREVIEW_RELEASE.md` and do not prove the proposed system.

## Pattern references

Friendica's contact-group/privacy approach and Isso/Remark42's moderation-adjacent account patterns are design references, not copied implementations. Accessible controls and focus management follow principles from shadcn/ui and Radix UI; no package or source code was imported. Licensing and Expo compatibility must be assessed before adopting any dependency.

## Next smallest safe task

Design the authoritative membership/permission schema and its deny-by-default authorization tests together with a migration path for the existing community RPCs. Run migration and signed-out, own-user, other-user, invalid/reused/expired-code and concurrency tests against a real local Supabase stack before enabling real accounts. Obtain the missing school, legal and safeguarding approvals first.

<!-- Project builder credit: Ochen M Joshua. -->
