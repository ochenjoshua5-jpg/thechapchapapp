// Storage deletion is deliberately separate from Auth deletion so failure never
// produces a false success. The bucket may not yet exist on older deployments.
type StorageEntry = { name: string; id: string | null };
type StorageError = { status?: number; statusCode?: string | number } | null;
export type MediaStorage = {
  getBucket(id: string): Promise<{ error: StorageError }>;
  from(id: string): {
    list(path: string, options: { limit: number; offset: number; sortBy: { column: string; order: 'asc' } }): Promise<{ data: StorageEntry[] | null; error: unknown }>;
    remove(paths: string[]): Promise<{ error: unknown }>;
  };
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function removeUserPostMedia(storage: MediaStorage, userId: string): Promise<void> {
  if (!uuid.test(userId)) throw new Error('Invalid authenticated user.');
  const { error: bucketError } = await storage.getBucket('post-media');
  if (bucketError) {
    if (Number(bucketError.status ?? bucketError.statusCode) === 404) return;
    throw new Error('Unable to check media storage.');
  }
  const bucket = storage.from('post-media');
  const pending = [userId];
  const paths: string[] = [];
  let directories = 0;
  while (pending.length) {
    const path = pending.pop()!;
    if (++directories > 10000) throw new Error('Too many storage folders.');
    for (let offset = 0;; offset += 1000) {
      const { data, error } = await bucket.list(path, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
      if (error || !data) throw new Error('Unable to list media storage.');
      for (const entry of data) {
        if (!entry.name || entry.name === '.' || entry.name === '..' || entry.name.includes('/')) throw new Error('Invalid media path.');
        const child = `${path}/${entry.name}`;
        if (entry.id === null) pending.push(child);
        else paths.push(child);
        if (paths.length + pending.length > 100000) throw new Error('Too many media files.');
      }
      if (data.length < 1000) break;
    }
  }
  for (let offset = 0; offset < paths.length; offset += 100) {
    const { error } = await bucket.remove(paths.slice(offset, offset + 100));
    if (error) throw new Error('Unable to remove media storage.');
  }
}
