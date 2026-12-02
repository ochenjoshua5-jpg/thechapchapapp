# ChapChap privacy information (draft)

Last updated 2 December 2026. This prototype is not approved for real student data. This document describes current code and needs legal and operational review before publication as a production policy.

## Information used

In Supabase mode, authentication uses email and password. A profile can contain display name, campus, pronouns, bio, interests, consent and visibility choices. The service can store posts, polls, reactions, votes, connection requests, reports, blocks and in-app notices. Authorized moderators may review safety reports and reported posts. Do not put sensitive personal information into posts or reports. Age is self-declared, not verified.

## Device and providers

Session tokens and app preferences are stored on the device or in the browser. Supabase provides hosted authentication and database processing in hosted mode. The operator's selected hosting region and infrastructure determine where data is processed. Synthetic demo data is stored locally. Real-user chat, replies and photo uploads are not enabled in the current build. End-to-end encryption is not claimed.

## Safety, retention and deletion

Report status and blocked users are available in Safety Centre. Reports are accessible to authorized moderators. No response time is guaranteed; in an emergency contact local emergency services or a trusted adult.

Signed-in users can request account deletion in My Space → Settings → Delete account. The function authenticates the caller and requests removal of their Auth account, profile and related data through database cascade rules, and attempts to remove files under the account's post-media prefix if the bucket exists. Deletion scope and behavior have not been verified end-to-end. Safety reports and append-only audit records may remain linked to identifiers. Backup handling and any legal retention period or exception are not established. See the external account-deletion page in `apps/mobile/public/delete-account.html` for current limitations.

## Contact

There is no verified public support inbox or external deletion-request channel configured. The operator must establish these before a Play release. Do not post passwords or personal details in public repository issues. This policy requires legal review, including applicable children's privacy requirements, before real users are onboarded.
