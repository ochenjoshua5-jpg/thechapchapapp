// Proposed local DTO validation only. No repository, endpoint or real-user route uses this module.
// The server must enforce access and return only public fields; client projection is not a privacy boundary.
export type Announcement = {
  id: string;
  body: string;
  publishedAt: string;
};

export type AnnouncementPage = {
  items: Announcement[];
  nextCursor: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;
const MAX_ITEMS = 50;
const MAX_BODY_CODE_POINTS = 1000;
const MAX_CURSOR_LENGTH = 2048;

export class InvalidAnnouncementPage extends Error {
  constructor() {
    super('Announcements could not be displayed. Refresh and try again.');
    this.name = 'InvalidAnnouncementPage';
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Projects only the proposed public fields. Does not authorize or fetch content. */
export function parseAnnouncementPage(value: unknown): AnnouncementPage {
  if (!record(value) || !Array.isArray(value.items) || value.items.length > MAX_ITEMS) {
    throw new InvalidAnnouncementPage();
  }
  const cursor = value.nextCursor;
  if (cursor !== null && (typeof cursor !== 'string' || cursor.length === 0 || cursor.length > MAX_CURSOR_LENGTH)) {
    throw new InvalidAnnouncementPage();
  }
  const ids = new Set<string>();
  const items = value.items.map((item: unknown): Announcement => {
    if (!record(item)
      || item.status !== 'published'
      || typeof item.id !== 'string' || !UUID.test(item.id)
      || typeof item.body !== 'string' || item.body.trim().length === 0
      || Array.from(item.body).length > MAX_BODY_CODE_POINTS
      || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(item.body)
      || typeof item.publishedAt !== 'string' || !TIMESTAMP.test(item.publishedAt)
      || !Number.isFinite(Date.parse(item.publishedAt))) {
      throw new InvalidAnnouncementPage();
    }
    const idKey = item.id.toLowerCase();
    if (ids.has(idKey)) throw new InvalidAnnouncementPage();
    ids.add(idKey);
    return { id: item.id, body: item.body, publishedAt: item.publishedAt };
  });
  return { items, nextCursor: cursor };
}
