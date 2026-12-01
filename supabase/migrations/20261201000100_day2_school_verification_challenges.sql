-- Day 2 verification is deliberately disabled pending a reviewed school workflow.
-- The existing campus catalog uses slug/label, and the profiles schema explicitly
-- requires verification_status = 'pending'. Do not create a partial challenge
-- table or relax that constraint: issuance, consent, expiry, atomic consumption,
-- rate limiting, and authorized staff operations must be designed and tested
-- together before enabling real-user verification.
--
-- This replaces a migration that could not run on a fresh database. If that old
-- migration was applied to any external environment, inspect and reconcile that
-- environment separately; changing a migration does not undo deployed objects.
begin;
commit;
