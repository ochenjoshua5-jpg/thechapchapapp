# ChapChap — Safeguarding Operations & Moderation Framework

> **Historical draft, not an active operating agreement.** No staff, school, schedules, emergency contacts or legal approvals have been verified. Some statements below describe proposed arrangements or features, not confirmed capability or coverage. Use `PILOT_SAFETY_RELEASE_EVIDENCE.md` for current gaps; do not rely on this document as proof of a staffed service.

**Product:** ChapChap — school-community pilot for Naalya Schools (Bweyogerene, Namugongo, Lugazi).
**Audience:** Students aged 13–19 (teen-safe, non-romantic community mode).
**Status:** Documentation only. Real-user chat remains OFF. No code changes accompany this document; `git diff --check` passed; no code tests were rerun for this documentation-only update.
**Branch:** `arena/488d9fcf-thechapchapapp`

---

## 1. Responsible school safeguarding role

ChapChap designates a **School Safeguarding Lead (SSL)** as the single accountable person for student safety on the platform. The SSL is a senior staff member employed by Naalya Schools (not an AI agent, not a volunteer, not a student).

### Designated Safeguarding Lead (DSL) responsibilities

| Responsibility | Detail |
|----------------|--------|
| Accountable owner | Ultimately responsible for all safeguarding decisions on ChapChap. |
| Report review | Reviews every report submitted through the app's Safety Centre. |
| Moderation decisions | Approves or rejects content takedowns, user restrictions, and bans. |
| Escalation owner | Decides when to escalate to school leadership, parents/guardians, law enforcement, or child-protection authorities. |
| Record-keeping | Maintains the moderation audit trail and evidence log for every action taken. |
| Training | Ensures all moderation staff are trained on child-safety, Uganda Data Protection and Privacy Act 2019, and platform policies. |
| Approver of record | Signs off on any change to moderation policy, staffing, or real-user chat enablement. |

**Named DSL (placeholder — to be completed by the school):**

```
Name: ________________________________________
Role: ________________________________________ (e.g., Deputy Headteacher / Child Protection Officer)
School: ______________________________________ (Naalya Schools — Bweyogerene / Namugongo / Lugazi)
Work email: ___________________________________
Work phone: ___________________________________
Appointed date: _______________________________
Review date: __________________________________ (review at least annually)
```

### Deputy Safeguarding Lead

A named deputy must be appointed to cover absences. The deputy has the same authority as the DSL when the DSL is unavailable.

```
Name: ________________________________________
Role: ________________________________________
Work email: ___________________________________
Work phone: ___________________________________
```

---

## 2. Staffing and coverage

Real-user chat is **disabled by default** and will remain off until a staffed safety model is approved by the DSL, school leadership, legal counsel, and store policy review. When chat or any real-user interaction is eventually enabled, the following staffing minimum applies.

### Moderation staffing model

| Role | Minimum staff | Coverage | Primary duties |
|------|---------------|----------|----------------|
| Designated Safeguarding Lead | 1 | School hours + on-call for emergencies | Final review of all reports; escalation decisions; record-keeping |
| Deputy Safeguarding Lead | 1 | School hours + DSL absence cover | Report review; supports DSL |
| Trained moderator / staff reviewer | 2+ | School hours (8:00–17:00 EAT, Mon–Fri during term) | Initial triage of reports; apply moderation states (pending/approved/rejected/removed); enforce blocks |

### Coverage expectations

- **During school term:** Reports are triaged within school hours. The DSL or deputy is reachable by phone for urgent safeguarding emergencies outside school hours.
- **Outside school term / holidays:** Real-user chat and interactive features should remain disabled, or coverage must be explicitly arranged and communicated to students and parents in advance. No student should be left without a safeguarding contact during an active chat period.
- **No 24/7 promise:** ChapChap does not promise 24-hour review. The app must not display any "reviewed within 24 hours" claim unless staffed operations can demonstrably meet it. The current honest position: review occurs during staffed school hours; urgent safeguarding matters use the emergency contact path below.

### Staff vetting requirements

All staff with access to student reports or moderation tools must:

1. Have a current background check / police clearance appropriate for working with children in Uganda.
2. Complete child-safeguarding training before accessing any moderation tool.
3. Sign a confidentiality agreement covering student data under the Uganda Data Protection and Privacy Act 2019.
4. Use only their own staff account — never a student account — to access moderation tools.

---

## 3. Escalation process

All reports enter through the in-app Safety Centre (report/block available at the point of use on posts, profiles, and groups). The escalation path below applies to every report.

### Level 1 — Initial triage (trained moderator)

- Reviews the report within staffed school hours.
- Classifies severity: low (spam, off-topic), medium (inappropriate language, mild conflict), high (bullying, harassment, self-harm indicators, sexual content, grooming indicators).
- Applies a moderation state to the reported content: pending / approved / rejected / removed.
- Applies a block if requested by the reporter (block removes access in Discover, feed, connections, and chat — backend-enforced).
- Logs the action in the moderation audit trail (moderator ID, timestamp, action, reason — no reporter identity exposed to the reported user).

### Level 2 — Designated Safeguarding Lead review

- The DSL reviews all medium- and high-severity reports, and any report where a moderator is unsure.
- DSL decides: content removal, user restriction (temporary), user ban, or no action.
- DSL determines whether the incident requires:
  - **Internal school response:** discussion with the student(s), parents/guardians, teachers.
  - **External referral:** Uganda Police (Child and Family Protection Unit), local child-protection authority, or probation/social welfare officer.
  - **Platform response:** temporary or permanent ban from ChapChap.

### Level 3 — Emergency escalation (immediate, same day)

For any report indicating imminent risk of harm (self-harm, suicide ideation, sexual abuse, grooming, threats of violence):

1. The moderator contacts the DSL or deputy **immediately by phone** (not via app message).
2. The DSL contacts the school's designated child-protection pathway and, where appropriate, Uganda Police or child-welfare services the same day.
3. Parents/guardians are notified per school policy and Ugandan law.
4. The incident is logged in the safeguarding register with timestamp, actions taken, and agencies contacted.

### Escalation contacts (to be completed by the school)

```
Designated Safeguarding Lead: ____________________  Phone: ____________________
Deputy Safeguarding Lead:     ____________________  Phone: ____________________
School Headteacher:           ____________________  Phone: ____________________
Uganda Police (CFPU):         ____________________  Phone: ____________________
Local child-welfare officer:  ____________________  Phone: ____________________
```

---

## 4. Approval details

No real-user chat, no interactive student-to-student messaging, and no public content visibility changes may be enabled until all approvals below are documented and signed.

### Required approvals before enabling real-user chat or interactive features

| Approver | What they approve | Evidence required |
|----------|-------------------|-------------------|
| Designated Safeguarding Lead | Staffed moderation model, staffing, coverage, escalation process | Signed SAFEGUARDING_OPERATIONS.md |
| School leadership (Headteacher / Board) | School-level approval for student use of interactive features | Signed authorization letter |
| Legal counsel (Uganda) | Compliance with Data Protection and Privacy Act 2019, children's data, consent, retention | Written legal opinion |
| Store policy review | Google Play Child Safety Standards, App Store Guideline 1.2 (UGC) | Documented review outcome |
| Product owner | Feature-gate decision (chat OFF until all above approvals) | Playbook ADR sign-off |

### Chat enablement gate

Real-user chat remains **OFF** until:

- [ ] A named DSL and deputy are appointed and trained.
- [ ] At least two trained moderators are staffed for coverage during school hours.
- [ ] The escalation process (Levels 1–3) is documented and tested.
- [ ] Emergency contacts (police, child welfare) are confirmed reachable.
- [ ] Legal counsel has reviewed data handling under Uganda DPOA 2019.
- [ ] Google Play and Apple App Store policy review confirms the app meets safety standards for a teen audience.
- [ ] The DSL signs off specifically on chat enablement.

Until all boxes are checked, ChapChap operates in **teen-safe, non-romantic community mode** with:
- Report/block available at point of use (Safety Centre).
- No romantic swipe/like/match, Super Nkusiimye, stranger DMs, calls, location sharing, or popularity scores.
- No public profile-visitor tracking or online-presence tracking.
- Synthetic/demo data only; no real student photos, IDs, phone numbers, or exact birthdates.

### Approval sign-off (placeholders — to be completed by the school)

```
Designated Safeguarding Lead signature: ____________________  Date: ____________
Deputy Safeguarding Lead signature:     ____________________  Date: ____________
School Headteacher signature:           ____________________  Date: ____________
Legal counsel (Uganda) signature:       ____________________  Date: ____________
Product owner approval (chat OFF):      ____________________  Date: ____________
```

---

## 5. What is deliberately NOT in scope for this document

This document covers the safeguarding operations framework only. It does **not** implement or promise:

- Real-user chat (remains OFF).
- Trusted age eligibility verification beyond the school-issued campus code process.
- Server messaging or Realtime authorization for chat.
- 24-hour review SLA (not staffed for 24/7).
- End-to-end encryption (not claimed; TLS only).
- Automated media moderation at scale.

These remain deferred until the approvals in Section 4 are complete and a separate technical implementation is reviewed.

---

## 6. Acknowledged gaps — not yet established

The following controls are **not yet established** in this build. Real-user chat and any
real-student use remain blocked until these are addressed:

| Gap | Status | Required before real-student use |
|-----|--------|----------------------------------|
| P0 alerts for critical safety events | Not established | Alert routing to DSL/deputy for urgent reports (self-harm, abuse, grooming, threats) |
| Response-time targets | Not established | Documented SLA for report triage and moderator review during staffed hours |
| Appeals process | Not established | Student/parent path to appeal a moderation decision, removal, or suspension |
| Retention automation | Not established | Automated retention/deletion schedule for reports, audit logs, and rate events |
| Complete queue-access auditing | Not established | Full audit of who accessed the moderator queue, when, and what action they took |
| Evidence handling | Awaits legal review | Defined process for preserving, transferring, and destroying report evidence under Uganda DPOA 2019 |
| Staffing verification | Needs verification | Confirmed DSL appointment, deputy coverage, and trained moderator roster |
| School escalation arrangements | Needs verification | Verified contact paths to Uganda Police (CFPU), child-welfare services, and parents/guardians |

Until these gaps are closed, ChapChap remains a **synthetic preview only**. No real student
data, photos, IDs, phone numbers, or exact birthdates may be collected.

---

## 7. Review cycle

This document must be reviewed at least annually, and immediately after:

- Any safeguarding incident on ChapChap.
- Any change to staffing or the DSL appointment.
- Any change to Ugandan child-protection or data-protection law.
- Any change to Google Play or Apple App Store safety policy.

**Next scheduled review:** ____________________ (no more than 12 months from DSL appointment).
