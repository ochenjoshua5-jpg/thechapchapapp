# ChapChap isolated staging plan

Status: **proposed, not authorized or deployed**. 1 December 2026.

## What exists and what this plan does

The connected Supabase project list returned only `fatumahs-closet`, marked inactive. Its name does not establish any relationship to ChapChap; do not restore, repurpose, inspect data or modify it. The owner has not identified or approved an isolated ChapChap project, its organization, region, cost or remote changes. A separate staging project is preferred; a database branch on a shared project alone does not establish isolation of every service and must not be assumed sufficient.

This plan is for synthetic developer testing, not a real-student pilot. Creating a project, applying migrations, configuring authentication or deploying functions each requires owner authorization of the exact target and action. No production data, students, invites or copied databases. Do not put passwords, secret keys or connection strings into this repository or chat.

## Owner decisions needed before provisioning

1. Identify an existing dedicated project by its displayed name/ref, **or** explicitly approve creation in a named organization and choose project name, region and acceptable cost/plan. Region and cross-border implications need privacy review; confirm Supabase's current available plans, capacity and charges rather than assuming a free slot.
2. Confirm that the project is isolated from other products and production, contains no real data, and will be used only for fictional test accounts. Record project owner and who can access it. Do not assume isolation from the name alone.
3. Approve separately the exact migration/function deployment and auth settings after reviewing their effects. No schema reset on a shared or unidentified project.
4. Before any APK build, explicitly approve the exact GitHub build environment, intended audience and owner-controlled signing method. An AAB or publication requires separate authorization. Never send signing material in chat.

## Technical work sequence and acceptance evidence

1. **Safeguarding decision:** school representative, counsel/privacy and safeguarding lead review `REVIEWER_BRIEF_REAL_USER_LAUNCH.md`. Determine whether the 17–20 scope and no-verification constraint can meet the actual access and safeguarding requirements. If not, real access remains off. Announcements are a possible future decision, not approved functionality.
2. **Inventory and design:** review current migrations, function behavior and authorization before deploying. The existing self-selected campus is not membership proof; plan a server-enforced single-community policy only after the access decision. Retain migration history. Document every exposed table/function, role, grant, RLS policy, sensitive field and audit/retention purpose.
3. **Release isolation:** create an explicitly selected real build graph with no demo repositories, accounts, sample content or silent fixture fallback. Test default failure on missing configuration. The existing `expo-router/entry`, preview workflow and separate blocked shell do not satisfy this requirement.
4. **Server and client slices:** implement email/password sessions, approved access controls, then the specifically approved feed experience. Defer student-authored posts and real-user interactions until the relevant safety decisions. Add server-authorized moderation, reporting, deletion and scoped auditing with default-deny authorization; don't trust client-supplied user, campus, age or role. Update `API_CONTRACTS.md` per slice.
5. **Local and CI validation:** use unit tests plus fresh native Supabase reset/pgTAP in CI with anonymous and multiple fictional users; check positive and negative RLS/RPC cases, forged identity and roles, direct-table bypass, pagination, duplicate requests, revocation and unavailable backend. A mocked in-memory database or passing CI is not proof of hosted or operational behavior.
6. **Approved staging validation:** only after explicit deployment approval, use two synthetic accounts on the exact isolated project. Exercise real auth, empty and populated feed, negative access, error/offline/restart, report delivery, moderator assignment and deletion/retention as relevant. Record failures and cleanup without real data; confirm email transport cannot deliver to real people. Do not claim staff coverage from technical tests.
7. **Artifact validation:** after build/signing approval, generate the authorized APK, inspect the actual merged manifest, package/version/target, permissions, bundle/assets/endpoints and signing certificate, hash and size. Test on Android including TalkBack, large text and offline. Store the artifact securely with expiry and report limitations. Play testing and production still require applicable policy and human sign-offs.

## GitHub references, principles only

- [Supabase RLS documentation](https://github.com/supabase/supabase/blob/master/apps/docs/content/guides/database/postgres/row-level-security.mdx): policies belong at the data boundary; test actual grants and roles.
- [OWASP Authorization Cheat Sheet](https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Authorization_Cheat_Sheet.md): deny by default and enforce checks server-side for each request.
- [Expo environment variables guide](https://github.com/expo/expo/blob/main/docs/pages/guides/environment-variables.mdx): public environment variables are embedded client-side and cannot hold secrets.

No external code or dependency is copied or added by this plan; evaluate license, maintenance and Expo SDK 58 compatibility before any future adoption.

## Current status

- Project creation/deployment: **NOT AUTHORIZED / NOT RUN**.
- Reviewer sign-offs, real accounts/feed/moderation and staged tests: **NOT COMPLETE**.
- Current full real-user APK: **NOT AVAILABLE**. No new build, invitation or publication has been started under this plan.
