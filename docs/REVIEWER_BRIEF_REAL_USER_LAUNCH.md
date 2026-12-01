# ChapChap: privacy and safeguarding review brief

**Status: draft for review, not legal advice or proof of approval.** Prepared 1 December 2026. No student data is included.

## What the owner wants

ChapChap is intended to be a non-romantic community for the school's **17–20 cohort**, with one community and no student-selected campus. The owner does not want school, age or identity verification, student IDs, school codes, phone/SMS or OTP. The owner would consider a read-only moderator-published announcements pilot after safeguards are approved; student-authored posts are desired later. Chat, media uploads, stranger DMs, romantic matching, precise location, popularity scores, public visitor/presence tracking, calls and public leaderboards remain off. The owner indicated school association was agreed but the authorizing representative and scope of that agreement were not supplied or independently confirmed.

**Core conflict to resolve:** A self-attested age, email address or selected field is bypassable and does not establish school membership, distinguish 17-year-olds from adults reliably, or prove any required permission. Can this product be offered safely and lawfully under the owner's no-verification requirement? If not, specify the conflict and keep the affected access/features off. Do not invent a verification process or assert that it is required everywhere without local advice.

## Questions for the school decision-maker

1. Who is authorized to approve the school's association with ChapChap? What exactly has been agreed, for which community, and does it cover the 17–20 cohort? Record approval separately; do not include student names or rosters here.
2. Is the initial pilot limited to announcements acceptable once all protections below are in place? Who approves publisher assignments and school communications?
3. Does the school require access limited to its own students? If yes, explain how that condition can be met under the owner's no-verification decision, or flag an unresolved conflict.

## Questions for counsel / privacy lead

1. Identify applicable jurisdictions, controller, contact and hosting/cross-border obligations. What safeguards, permission or consent must be in place before collecting or processing data for a 17-year-old? What changes at 18 and at age 21? Avoid assuming universal parental consent; cite the actual applicable rules.
2. Which age/minor and access restrictions need effective enforcement, and can they be met without verification? What can truthfully be stated in user-facing terms?
3. What data is necessary for accounts, posts, moderation and security; what are approved retention periods, purposes, access rights and processors? Identify deletion, withdrawal, backup and narrowly justified safety-evidence exceptions, plus external deletion process.
4. Review terms, privacy notice, community standards, reporting and appeals, and applicable Google Play target audience, UGC, child safety, Data Safety and account-deletion requirements. Name decisions and owners; do not certify before actual evidence.

## Questions for safeguarding lead and trained deputy

1. What protections are needed when 17-year-olds and adults can see or respond to the same content, given age is not verified? Should interactions be disabled until an effective model exists?
2. Who monitors reports, during which real hours, via which tested channel? Who is the trained backup, who can remove content, and how are emergencies and suspected child exploitation escalated? No response-time promise until operations support it.
3. Approve content rules, prepublication/retrospective moderation, report categories, block behavior, queue scope, evidence access, appeals and incident response. Test report delivery and an authorized moderator action with synthetic accounts.
4. Decide what can launch first: read-only announcements or student-authored posts; define the evidence required before moving between them.

## Technical evidence for reviewer

- No real hosted backend or live feed is currently configured. The standalone blocked shell is not an APK or production build. The synthetic preview includes fake data and demo reports remain on-device.
- Existing prototype community RPCs use a campus that can be set by a user; this is not proof of membership. The planned single-community server access policy is not implemented.
- The existing moderator queue was global to assigned moderators rather than proven appropriately scoped. Staff, alerts and response-time coverage are not established.
- Account deletion removes an authenticated Auth user, but the full treatment of posts, safety evidence/audit and backups is not yet approved or demonstrated. No complete-erasure claim should be made.
- No two-account staged end-to-end, actual Android device, real report delivery or verified production-signed APK test has been completed for the proposed service.

## Decision record template

For each item record: **decision**, **scope / conditions**, **reviewer role and name**, **date**, **evidence/link stored securely**, **remaining blockers**, and **expiry/review date** where appropriate. Do not place real students' personal data, IDs, passwords, keys, raw evidence or guardian contact details in this repository or agent chat.

| Decision | Status |
|---|---|
| School association and intended cohort scope | Details pending |
| No-verification access and 17-year-old protections | Pending counsel/safeguarding |
| Actual moderation staffing and incident escalation | Pending |
| Data controller, privacy/retention/deletion | Pending |
| Real-user announcements pilot | Not approved |
| Student-authored posts | Not approved for real use |
| Staging project changes and deployment | Require separate owner authorization |

Until applicable gates pass: **NO-GO for real-student pilot and public release.**
