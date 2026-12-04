import { validateDeleteRequest } from './guards.ts';

// Plain assertion helper: no remote test-library import, so tests run offline.
function assertEquals(actual: unknown, expected: unknown, message?: string): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${message ?? 'assertEquals'}: expected ${e}, got ${a}`);
}

const base = {
  method: 'POST',
  origin: null as string | null,
  allowedOrigin: undefined as string | undefined,
  rawBody: '{}',
  authorization: 'Bearer token-abc',
};

Deno.test('accepts a POST with an empty body and a bearer token', () => {
  const result = validateDeleteRequest(base);
  assertEquals(result, { ok: true, bearerToken: 'token-abc' });
});

Deno.test('rejects every method except POST', () => {
  for (const method of ['GET', 'PUT', 'DELETE', 'PATCH']) {
    assertEquals(validateDeleteRequest({ ...base, method }).ok, false, method);
  }
  assertEquals(validateDeleteRequest({ ...base, method: 'GET' }), { ok: false, status: 405, error: 'Method not allowed.' });
});

Deno.test('rejects a request from an origin other than the configured app origin', () => {
  const result = validateDeleteRequest({ ...base, origin: 'https://evil.example', allowedOrigin: 'https://chapchapapp.netlify.app' });
  assertEquals(result, { ok: false, status: 403, error: 'This app origin is not allowed.' });
});

Deno.test('accepts the configured app origin', () => {
  const result = validateDeleteRequest({ ...base, origin: 'https://chapchapapp.netlify.app', allowedOrigin: 'https://chapchapapp.netlify.app' });
  assertEquals(result.ok, true);
});

Deno.test('ignores origin when no allowed origin is configured', () => {
  const result = validateDeleteRequest({ ...base, origin: 'https://anything.example', allowedOrigin: undefined });
  assertEquals(result.ok, true);
});

Deno.test('rejects any body field so a caller cannot choose an account identifier', () => {
  for (const rawBody of ['{"userId":"00000000-0000-4000-8000-000000000001"}', '{"email":"a@b.test"}', '{"confirm":true}']) {
    assertEquals(validateDeleteRequest({ ...base, rawBody }), {
      ok: false,
      status: 400,
      error: 'This endpoint accepts no account identifier.',
    }, rawBody);
  }
});

Deno.test('rejects a non-object or unparseable body', () => {
  for (const rawBody of ['', 'not json', '[]', 'null', '"text"', '42']) {
    assertEquals(validateDeleteRequest({ ...base, rawBody }).ok, false, rawBody);
  }
});

Deno.test('requires a bearer token and never accepts a basic or empty credential', () => {
  for (const authorization of [null, '', 'Basic abc', 'Bearer', 'Bearer    ', 'token-only']) {
    assertEquals(validateDeleteRequest({ ...base, authorization }).ok, false, String(authorization));
  }
  assertEquals(validateDeleteRequest({ ...base, authorization: 'Bearer    ' }), {
    ok: false,
    status: 401,
    error: 'Sign in again before deleting your account.',
  });
});

Deno.test('trims whitespace around the bearer token', () => {
  assertEquals(validateDeleteRequest({ ...base, authorization: 'Bearer   spaced-token  ' }), {
    ok: true,
    bearerToken: 'spaced-token',
  });
});
