export const DEMO_SAFETY_PEOPLE = [
  { userId: '00000000-0000-4000-8000-000000000005', displayName: 'Ari Example' },
  { userId: '00000000-0000-4000-8000-000000000006', displayName: 'Kito Sample' },
  { userId: '00000000-0000-4000-8000-000000000007', displayName: 'Nia Demo' },
  { userId: '00000000-0000-4000-8000-000000000008', displayName: 'Lumi Example' },
] as const;

/** Synthetic feed-author links exercise block propagation without exposing IDs in feed cards. */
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
