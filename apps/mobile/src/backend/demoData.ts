import { CAMPUS_OPTIONS as DEMO_CAMPUSES, INTEREST_OPTIONS as DEMO_INTERESTS } from '@/src/backend/catalog';
import type { CommunityDiscoveryItem } from '@/src/backend/types';

export { DEMO_CAMPUSES, DEMO_INTERESTS };

/** Synthetic community fixture. It deliberately contains no person/profile cards. */
export const DEMO_GROUPS: readonly CommunityDiscoveryItem[] = [
  {
    id: 'bweyogerere-study-sprint',
    kind: 'group',
    title: 'Study Sprint Circle',
    summary: 'A friendly space for quiet study goals and sharing reading tips.',
    campusSlug: 'bweyogerere',
    interestSlugs: ['study-skills', 'reading'],
  },
  {
    id: 'bweyogerere-weekend-football',
    kind: 'group',
    title: 'Weekend Football',
    summary: 'Talk formations, favorite teams, and the next friendly match.',
    campusSlug: 'bweyogerere',
    interestSlugs: ['football'],
  },
  {
    id: 'namugongo-creative-corner',
    kind: 'group',
    title: 'Creative Corner',
    summary: 'Share small art ideas, playlists, and creative prompts.',
    campusSlug: 'namugongo',
    interestSlugs: ['art', 'music'],
  },
  {
    id: 'namugongo-board-games',
    kind: 'group',
    title: 'Board Game Break',
    summary: 'Swap easy-to-learn game ideas for a relaxed break.',
    campusSlug: 'namugongo',
    interestSlugs: ['board-games'],
  },
  {
    id: 'lugazi-green-steps',
    kind: 'group',
    title: 'Green Steps Club',
    summary: 'Collect simple ideas for caring for nearby shared spaces.',
    campusSlug: 'lugazi',
    interestSlugs: ['environment', 'art'],
  },
  {
    id: 'lugazi-code-and-create',
    kind: 'group',
    title: 'Code & Create',
    summary: 'Beginner-friendly coding puzzles and project sketches.',
    campusSlug: 'lugazi',
    interestSlugs: ['coding', 'study-skills'],
  },
];
