// Account deletion runs in the trusted Supabase Edge Function runtime.
// Never move SUPABASE_SERVICE_ROLE_KEY into the mobile app or accept a caller-selected user ID.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { removeUserPostMedia } from './storage.ts';

const headersFor = (request: Request) => {
  const origin = request.headers.get('origin');
  const configuredOrigin = Deno.env.get('CHAPCHAP_ALLOWED_ORIGIN');
  return {
    'Access-Control-Allow-Origin': configuredOrigin ?? origin ?? '*',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
};

function jsonResponse(request: Request, status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headersFor(request), 'Content-Type': 'application/json; charset=utf-8' },
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: headersFor(request) });
  }
  if (request.method !== 'POST') {
    return jsonResponse(request, 405, { error: 'Method not allowed.' });
  }

  const origin = request.headers.get('origin');
  const allowedOrigin = Deno.env.get('CHAPCHAP_ALLOWED_ORIGIN');
  if (origin && allowedOrigin && origin !== allowedOrigin) {
    return jsonResponse(request, 403, { error: 'This app origin is not allowed.' });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, 400, { error: 'This endpoint accepts no account identifier.' });
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body) || Object.keys(body).length > 0) {
    return jsonResponse(request, 400, { error: 'This endpoint accepts no account identifier.' });
  }

  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return jsonResponse(request, 401, { error: 'Sign in again before deleting your account.' });
  }
  const bearerToken = authorization.slice('Bearer '.length).trim();
  if (!bearerToken) {
    return jsonResponse(request, 401, { error: 'Sign in again before deleting your account.' });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(request, 503, { error: 'Account deletion is not configured.' });
  }

  try {
    // Validate the bearer token with Auth; never trust an ID or email from the request body.
    const userClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(bearerToken);
    if (userError || !userData.user) {
      return jsonResponse(request, 401, { error: 'Sign in again before deleting your account.' });
    }

    // Use only the verified Auth identity. Cleanup is retryable and must finish before
    // Auth deletion; existing profile foreign-key cascades remove linked current tables.
    // Safety audit records and backups do not cascade and are not claimed as erased.
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await removeUserPostMedia(adminClient.storage, userData.user.id);
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(userData.user.id, false);
    if (deleteError) {
      return jsonResponse(request, 409, { error: 'Account deletion could not be confirmed.' });
    }

    return jsonResponse(request, 200, { deleted: true });
  } catch {
    return jsonResponse(request, 503, { error: 'Account deletion could not be reached. Please try again.' });
  }
});
