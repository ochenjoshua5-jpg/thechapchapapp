// School verification is intentionally unavailable until a reviewed school
// workflow and an atomic, rate-limited server-side implementation are ready.
// In particular, never consume a challenge or set a profile from this endpoint.
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

Deno.serve((request: Request): Response => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405, headers });
  }
  return Response.json({ error: 'School verification is not available.' }, { status: 503, headers });
});
