// Pure request guards for account deletion. Kept free of I/O so they can be tested without a
// running server. Identity always comes from a verified bearer token, never from the body.

export type GuardResult =
  | { ok: true; bearerToken: string }
  | { ok: false; status: number; error: string };

export function validateDeleteRequest(input: {
  method: string;
  origin: string | null;
  allowedOrigin: string | undefined;
  rawBody: string;
  authorization: string | null;
}): GuardResult {
  if (input.method !== 'POST') {
    return { ok: false, status: 405, error: 'Method not allowed.' };
  }

  if (input.origin && input.allowedOrigin && input.origin !== input.allowedOrigin) {
    return { ok: false, status: 403, error: 'This app origin is not allowed.' };
  }

  // Reject any body fields, so no caller-chosen account identifier is ever read.
  let body: unknown;
  try {
    body = JSON.parse(input.rawBody);
  } catch {
    return { ok: false, status: 400, error: 'This endpoint accepts no account identifier.' };
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body) || Object.keys(body).length > 0) {
    return { ok: false, status: 400, error: 'This endpoint accepts no account identifier.' };
  }

  const authorization = input.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Sign in again before deleting your account.' };
  }
  const bearerToken = authorization.slice('Bearer '.length).trim();
  if (!bearerToken) {
    return { ok: false, status: 401, error: 'Sign in again before deleting your account.' };
  }

  return { ok: true, bearerToken };
}
