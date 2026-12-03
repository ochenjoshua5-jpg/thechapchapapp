# Recovery and response runbook — draft, untested

No production operator, backup configuration, monitoring provider, coverage schedule or monitored contact has been confirmed. This is not a completed restore drill or approved incident procedure. Use synthetic data in a disposable environment for rehearsal. Never paste access tokens, backup contents, private account details or service keys into logs, issues or chat.

## Supabase backup restore

1. Authorized administrator confirms incident scope, named incident lead, current project reference, available backup types, backup/retention entitlement and provider instructions in the Supabase dashboard. Do not assume every plan includes a particular backup or point-in-time restore.
2. Preserve relevant logs and get owner/counsel approval for incident evidence and any restore point. Establish RPO/RTO and identify what would be lost; database restore does not by itself prove recovery of Storage objects, Auth configuration, secrets, Edge Functions or external integrations.
3. First rehearse in an explicitly authorized **disposable** project: follow the current dashboard/provider restore instructions appropriate to that project's backup type. Never restore a production backup to an environment without authorization and appropriate access controls. Prefer a separately prepared synthetic test backup to avoid copying real data.
4. Verify migrations, authorization, Auth, object-store references, deletion behavior, data integrity and application flows; document restore time, missing components and operator sign-off. Test service-role permissions carefully, without placing credentials in the client.
5. Production recovery requires explicit change approval, a communication plan and a verified rollback point. Record incident ID, UTC times, restore point, affected services, validation and decisions in the approved restricted register. Confirm retention and legal holds before deleting evidence.

## Netlify rollback

1. Authorized operator identifies the site and a previously verified deploy, its exact commit, environment/configuration and known vulnerabilities. A previous successful build is not automatically safe or compatible with the current database.
2. In the Netlify site's Deploys view, inspect that deploy and use Netlify's rollback/publish controls according to current platform documentation and the approved change process. Do not rerun migrations or alter secrets as part of an unreviewed rollback.
3. Verify the deployed domain, entry bundle, sign-in, static resources, authentication redirects and critical safety controls with synthetic accounts only. Check backend/schema compatibility and incident monitoring; record deploy ID, time, operator and outcome. Revert or pause access if verification fails.

## Reports and on-call

**Unstaffed / not operational.** No individual, rota, monitored support channel, school liaison or escalation contact has been supplied. Do not use this as proof of coverage or promise a response time. Before real-user submissions, owner appoints trained responders and deputies, records coverage and verified out-of-band contacts, defines actions when coverage is absent, and obtains counsel-approved child-safety/referral and evidence-retention procedures. See `PILOT_SAFETY_RELEASE_EVIDENCE.md` for draft triage, training and checklist material.
