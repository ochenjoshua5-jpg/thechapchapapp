# ChapChap — Privacy Policy

**Effective date:** 2026-12-01  
**Product:** ChapChap — school community prototype for Naalya Schools (Bweyogerere, Namugongo, Lugazi)  
**Status:** Synthetic preview / demo only. Not a production student app. No real student data is collected.

---

## 1. What this app is

ChapChap is a prototype school-community app built for evaluation purposes. It runs in **synthetic demo mode by default**: all campus names, group names, member names, posts, polls, conversations, and reports are fictional fixtures stored locally on the device. No real student records, photos, IDs, phone numbers, dates of birth, timetables, or location data are collected, stored, or transmitted.

This app is **not** production-ready and is **not** approved for use with real student data. Real-user chat remains off.

---

## 2. Data we do not collect

ChapChap deliberately does **not** collect or store:

- Real student names (beyond fictional demo fixture display names)
- Date of birth or age verification
- Phone numbers or SMS
- Email addresses (beyond optional local Supabase email/password in a self-hosted local test stack)
- Student ID numbers or admission numbers
- Guardian or parent contact details
- Home addresses or exact location / GPS coordinates
- Timetables, class schedules, or school roster evidence
- Profile photos or any media uploads
- Biometric or health data
- Government-issued ID documents

---

## 3. Data stored locally on your device (demo mode only)

When you use the synthetic demo, the following device-local data may be stored using AsyncStorage / SecureStore:

- A demo session marker (to recognize the synthetic demo account on relaunch)
- Your selected campus filter (Bweyogerere / Namugongo / Lugazi)
- Your onboarding progress and consent acceptance state
- Your display name, pronouns, bio, interests, and privacy setting (restricted / campus)
- Your block list (people you have blocked in the demo)
- Draft posts you have composed but not sent
- Demo conversation message history (local synthetic fixture only)

This data stays on your device. It is not sent to a server, not shared with another user, and not visible to school staff. Signing out or deleting your demo account removes this local data.

---

## 4. Optional local Supabase (development only)

If you choose to run a local Supabase stack for development testing, ChapChap may store:

- A local email/password auth account (only if `EXPO_PUBLIC_LOCAL_SIGNUP_ENABLED=true` is set in a development `.env` file)
- An owner-only profile row (campus, consent state, display name, pronouns, bio, interests, visibility preferences, verification status)
- Posts, polls, reactions, votes, reports, blocks, and connection requests you create in the local test stack

This local Supabase data is **never** sent to ChapChap developers, Naalya Schools, or any third party. It exists only on your local machine. A service-role key is never embedded in the mobile app; it is read only inside server-side Edge Functions that are not part of the app bundle.

---

## 5. Consent and age

ChapChap is designed as a **teen-safe, non-romantic community mode** for students aged 13–19. It does **not** verify age and does **not** collect date of birth. Acceptance of the onboarding notice (`chapchap-onboarding-notice-v1`) is required before accessing community features (Discover, Feed, UGC). Consent is recorded server-side via an allow-listed RPC; the client cannot bypass it.

No dating, swipe, like, match, romantic, or stranger-DM features are enabled. The migration seeds all romantic feature gates as `false` for teen audience mode.

---

## 6. Reports and blocks

Reports and blocks are available at the point of use (posts, profiles, groups) through the Safety Centre. In demo mode, reports and blocks are device-local synthetic exercises — they are not sent to a moderator and no review schedule exists. In a future local Supabase deployment, reports and blocks are stored in owner-scoped tables with append-only audit logging. No moderator is provisioned by the migration; moderator roles must be assigned out-of-band by a trusted service role.

---

## 7. Data retention

- **Demo data:** Remains on your device until you sign out or delete your demo account.
- **Safety audit log:** Append-only; updates and deletes are rejected by database trigger.
- **Safety rate events:** Opportunistically pruned after 7 days.
- **Account deletion:** Permanently removes the local account and profile data. No safety-evidence retention exception is implemented or approved.

---

## 8. Sharing and third parties

ChapChap does not share personal data with any third party. No analytics, advertising, or tracking SDKs are integrated. No data is sold, rented, or disclosed to advertisers.

---

## 9. Children's data and Uganda DPOA 2019

ChapChap is designed with the Uganda Data Protection and Privacy Act 2019 in mind:

- Data minimization: only allow-listed profile fields are collected.
- Purpose limitation: data is used only for the school-community prototype functions described here.
- No automated decision-making or profiling.
- Consent is obtained before UGC access.
- Data is stored locally or in a self-hosted local Supabase stack; no cross-border transfer is configured.

A written legal opinion from Ugandan counsel is required before any real student data is collected or any real-user chat is enabled.

---

## 10. Your rights

You may:

- View your own report status and block list in the Safety Centre
- Unblock any person you have previously blocked
- Delete your account (demo or local Supabase) at any time
- Request correction or deletion of your local profile data by deleting your account

---

## 11. Security

- All database tables have Row Level Security (RLS) enabled and forced.
- Clients use only a public anon/publishable key; no service-role key is embedded in the app.
- Hosted Supabase URLs and service-role/secret keys are rejected by the client configuration.
- The app does not log passwords, session tokens, email addresses, or private profile data.
- TLS is used for any network connection; end-to-end encryption is not claimed.

---

## 12. Changes to this policy

This privacy policy applies to the synthetic prototype only. It will be reviewed and updated before any production or store release, following Ugandan legal counsel review and Google Play / Apple App Store policy review.

---

## 13. Contact

This is a prototype with no operational support channel. For questions about this privacy policy, contact the ChapChap product owner through the repository: https://github.com/ochenjoshua5-jpg/thechapchapapp

---

*This privacy policy is a draft for evaluation purposes. It is not legal advice and must be reviewed by Ugandan counsel before any real-user or production use.*