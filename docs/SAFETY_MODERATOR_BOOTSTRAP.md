# Safety moderator bootstrap (trusted database administrator only)

The repository already has `public.assign_safety_moderator(uuid, text)`, an audited,
service-role-only function that writes the private `safety_moderators` table. Do not
expose a service-role key in the app or use this procedure from a client. No moderator
is provisioned automatically. This does not make moderation operational by itself.

After creating the intended Auth user and its active profile, a trusted administrator
can run the following in the Supabase Dashboard SQL editor as the privileged database
owner. Replace the example text with the intended user's actual UUID; do not paste a
password or key. The transaction-local claim satisfies the existing RPC's
`auth.role()` check; the assignment is recorded in the existing safety audit log.

```sql
begin;
select pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
select public.assign_safety_moderator('REPLACE-WITH-USER-UUID'::uuid, 'moderator');
commit;
```

The administrator should verify the assignment and their operational access in a
controlled environment. To revoke, use the same transaction and claim with
`public.revoke_safety_moderator('REPLACE-WITH-USER-UUID'::uuid)`. The editor runs
with elevated privileges; do not grant untrusted users SQL editor access. The function
rejects missing or inactive profiles. Existing pgTAP tests cover denial to anonymous
and ordinary authenticated callers and authorized moderator access.
