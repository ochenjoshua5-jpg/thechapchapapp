import { removeUserPostMedia, type MediaStorage } from './storage.ts';
const id = '00000000-0000-4000-8000-000000000001';
function assert(value: unknown) { if (!value) throw new Error('Assertion failed'); }
Deno.test('removes only files below the authenticated user path, including nested folders', async () => {
  const removed: string[] = [];
  const storage: MediaStorage = {
    getBucket: async () => ({ error: null }),
    from: () => ({
      list: async (path) => ({ error: null, data: path === id ? [{ name: 'file.jpg', id: 'one' }, { name: 'nested', id: null }] : [{ name: 'other.jpg', id: 'two' }] }),
      remove: async (paths) => { removed.push(...paths); return { error: null }; },
    }),
  };
  await removeUserPostMedia(storage, id);
  assert(removed.length === 2 && removed.includes(`${id}/file.jpg`) && removed.includes(`${id}/nested/other.jpg`));
});
Deno.test('ignores a missing bucket but fails closed on access errors', async () => {
  const storage = { getBucket: async () => ({ error: { status: 404 } }), from: () => { throw new Error('must not list'); } } as MediaStorage;
  await removeUserPostMedia(storage, id);
  const denied = { ...storage, getBucket: async () => ({ error: { status: 403 } }) };
  let failed = false;
  try { await removeUserPostMedia(denied, id); } catch { failed = true; }
  assert(failed);
});
Deno.test('fails if storage removal fails', async () => {
  const storage: MediaStorage = { getBucket: async () => ({ error: null }), from: () => ({
    list: async () => ({ data: [{ name: 'file.jpg', id: 'one' }], error: null }),
    remove: async () => ({ error: new Error('failed') }),
  }) };
  let failed = false;
  try { await removeUserPostMedia(storage, id); } catch { failed = true; }
  assert(failed);
});
