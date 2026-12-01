import { handleSchoolVerification } from './handler.ts';

function equal(actual: unknown, expected: unknown): void {
  if (actual !== expected) throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

Deno.test('POST stays unavailable regardless of supplied identity or challenge', async () => {
  for (const body of ['', '{not-json', JSON.stringify({ userId: 'fake-user', campusCode: 'BWY', challengeCode: 'fake-code' })]) {
    const response = handleSchoolVerification(new Request('http://example.test/', {
      method: 'POST', headers: { authorization: 'Bearer fake-token' }, body,
    }));
    equal(response.status, 503);
    equal(response.headers.get('cache-control'), 'no-store');
    equal(JSON.stringify(await response.json()), JSON.stringify({ error: 'School verification is not available.' }));
  }
});

Deno.test('preflight is safe and unsupported methods are denied', () => {
  const options = handleSchoolVerification(new Request('http://example.test/', { method: 'OPTIONS' }));
  equal(options.status, 204);
  equal(options.headers.get('access-control-allow-methods'), 'POST, OPTIONS');
  for (const method of ['GET', 'PUT', 'DELETE']) {
    equal(handleSchoolVerification(new Request('http://example.test/', { method })).status, 405);
  }
});

Deno.test('local HTTP server returns the same fail-closed result', async () => {
  const server = Deno.serve({ hostname: '127.0.0.1', port: 0, onListen: () => {} }, handleSchoolVerification);
  try {
    const address = server.addr;
    if (address.transport !== 'tcp') throw new Error('Expected a local TCP server');
    const response = await fetch(`http://127.0.0.1:${address.port}/`, { method: 'POST', body: '{}' });
    equal(response.status, 503);
    equal((await response.json()).error, 'School verification is not available.');
  } finally {
    await server.shutdown();
  }
});
