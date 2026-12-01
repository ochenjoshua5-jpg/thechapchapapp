// Server-authoritative school membership and campus verification for ChapChap.
// Runs only in the trusted Supabase Edge Function runtime.
// Never accepts a client-supplied user ID; identity is derived from the bearer token.
// Never returns a roster, admission number, or any other student's data.
//
// Zero-cost path: this function is called with the anon key from the mobile app.
// It does not send SMS, email, or any paid message.
//
// Returns: { status: 'verified' | 'pending' | 'rejected' } only.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
  'Content-Type': 'application/json; charset=utf-8',
  Vary: 'Origin',
} as const;

function json(status: number, body: Record<string, unknown>, origin?: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Access-Control-Allow-Origin': origin ?? '*',
    },
  });
}

type VerifyBody = {
  campusCode?: unknown;
  challengeCode?: unknown;
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

Deno.serve(async (request: Request): Promise<Response> => {
  const origin = request.headers.get('origin');

  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: { ...CORS_HEADERS, 'Access-Control-Allow-Origin': origin ?? '*' } });
  }

  if (request.method !== 'POST') {
    return json(405, { error: 'Method not allowed.' }, origin);
  }

  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return json(401, { error: 'Sign in again before verifying school membership.' }, origin);
  }
  const bearerToken = authorization.slice('Bearer '.length).trim();

  let body: VerifyBody;
  try {
    body = (await request.json()) as VerifyBody;
  } catch {
    return json(400, { error: 'Send campusCode and challengeCode.' }, origin);
  }

  const { campusCode, challengeCode } = body;
  if (!isNonEmptyString(campusCode) || !isNonEmptyString(challengeCode)) {
    return json(400, { error: 'Send campusCode and challengeCode.' }, origin);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json(503, { error: 'School verification is not configured.' }, origin);
  }

  // 1. Validate the bearer token with Auth; never trust an ID from the request body.
  const userClient: SupabaseClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: authorization } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(bearerToken);
  if (userError || !userData.user) {
    return json(401, { error: 'Sign in again before verifying school membership.' }, origin);
  }
  const userId = userData.user.id;

  // 2. Server-only verification. The client cannot set campus or verified status.
  const adminClient: SupabaseClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Look up the campus by code; never return the roster or any other student's data.
  // campuses uses slug as its primary key; code is a unique verification token.
  const { data: campus, error: campusError } = await adminClient
    .from('campuses')
    .select('slug, code, is_active')
    .eq('code', campusCode.trim())
    .single();

  if (campusError || !campus || !(campus as { is_active: boolean }).is_active) {
    return json(200, { status: 'rejected' }, origin);
  }
  const campusSlug = (campus as { slug: string }).slug;

  // Look up a pending verification challenge for this user + campus.
  const { data: challenge, error: challengeError } = await adminClient
    .from('verification_challenges')
    .select('id, status, expires_at')
    .eq('user_id', userId)
    .eq('campus_slug', campusSlug)
    .eq('code', challengeCode.trim())
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (challengeError || !challenge) {
    return json(200, { status: 'rejected' }, origin);
  }
  const challengeRow = challenge as { expires_at: string | null };
  if (challengeRow.expires_at && new Date(challengeRow.expires_at) < new Date()) {
    return json(200, { status: 'rejected' }, origin);
  }

  // Mark the challenge consumed and set the profile server-side.
  const { error: updateError } = await adminClient
    .from('verification_challenges')
    .update({ status: 'verified' })
    .eq('id', (challenge as { id: string }).id);

  if (updateError) {
    return json(200, { status: 'rejected' }, origin);
  }

  const { error: profileError } = await adminClient
    .from('profiles')
    .update({ campus_slug: campusSlug, verification_status: 'verified' })
    .eq('id', userId);

  if (profileError) {
    return json(200, { status: 'rejected' }, origin);
  }

  return json(200, { status: 'verified' }, origin);
});
