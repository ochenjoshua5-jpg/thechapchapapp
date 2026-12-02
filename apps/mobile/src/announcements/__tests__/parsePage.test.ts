import { InvalidAnnouncementPage, parseAnnouncementPage } from '@/src/announcements/parsePage';

const announcement = {
  id: '00000000-0000-4000-8000-000000000301',
  body: 'A fictional community update.',
  publishedAt: '2026-12-01T12:00:00Z',
  status: 'published',
};

describe('proposed announcement DTO parser (unwired)', () => {
  it('keeps a genuine empty page empty', () => {
    expect(parseAnnouncementPage({ items: [], nextCursor: null })).toEqual({ items: [], nextCursor: null });
  });

  it('projects only public fields and preserves an opaque cursor', () => {
    expect(parseAnnouncementPage({
      items: [{ ...announcement, authorEmail: 'fictional@example.test', privateEvidence: 'private fixture' }],
      nextCursor: 'opaque-cursor', internalRole: 'moderator',
    })).toEqual({
      items: [{ id: announcement.id, body: announcement.body, publishedAt: announcement.publishedAt }],
      nextCursor: 'opaque-cursor',
    });
  });

  it.each(['pending', 'draft', 'removed', 'rejected', null])('fails closed on status %s', (status) => {
    expect(() => parseAnnouncementPage({ items: [{ ...announcement, status }], nextCursor: null }))
      .toThrow(InvalidAnnouncementPage);
  });

  it.each([
    { ...announcement, id: 'bad-id' },
    { ...announcement, body: '  ' },
    { ...announcement, body: 'x'.repeat(1001) },
    { ...announcement, body: 'bad\u0000text' },
    { ...announcement, publishedAt: 'not-a-date' },
    { ...announcement, publishedAt: '2026-12-01' },
  ])('rejects malformed content without echoing it', (item) => {
    expect(() => parseAnnouncementPage({ items: [item], nextCursor: null }))
      .toThrow('Announcements could not be displayed. Refresh and try again.');
  });

  it('rejects duplicate IDs rather than hiding an inconsistent page', () => {
    expect(() => parseAnnouncementPage({ items: [announcement, announcement], nextCursor: null }))
      .toThrow(InvalidAnnouncementPage);
  });

  it.each([undefined, '', 'x'.repeat(2049), 12])('rejects invalid cursor %p', (nextCursor) => {
    expect(() => parseAnnouncementPage({ items: [], nextCursor })).toThrow(InvalidAnnouncementPage);
  });

  it('rejects oversized pages and a missing item list', () => {
    expect(() => parseAnnouncementPage({ items: Array(51).fill(announcement), nextCursor: null }))
      .toThrow(InvalidAnnouncementPage);
    expect(() => parseAnnouncementPage({ nextCursor: null })).toThrow(InvalidAnnouncementPage);
  });
});
