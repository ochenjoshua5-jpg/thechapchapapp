export const DEMO_SAFETY_PEOPLE = [
  { userId: '00000000-0000-4000-8000-000000000005', displayName: 'Ari' },
  { userId: '00000000-0000-4000-8000-000000000006', displayName: 'Kito' },
  { userId: '00000000-0000-4000-8000-000000000007', displayName: 'Nia' },
  { userId: '00000000-0000-4000-8000-000000000008', displayName: 'Lumi' },
] as const;

/** Feed-author links support block filtering without exposing IDs in feed cards. */
export const DEMO_POST_AUTHOR_BY_ID: Readonly<Record<string, string>> = {
  '00000000-0000-4000-8000-000000000201': DEMO_SAFETY_PEOPLE[0].userId,
  '00000000-0000-4000-8000-000000000202': DEMO_SAFETY_PEOPLE[1].userId,
};

export const DEMO_GROUP_IDS = [
  'bweyogerere-study-sprint',
  'bweyogerere-weekend-football',
  'namugongo-creative-corner',
  'namugongo-board-games',
  'lugazi-green-steps',
  'lugazi-code-and-create',
] as const;
