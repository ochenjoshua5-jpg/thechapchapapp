import type { CampusOption, CommunityDiscoveryItem, InterestOption } from '@/src/backend/types';

export const DEMO_CAMPUSES: readonly CampusOption[] = [
  { slug: 'bweyogerere', label: 'Bweyogerere' },
  { slug: 'namugongo', label: 'Namugongo' },
  { slug: 'lugazi', label: 'Lugazi' },
];

export const DEMO_INTERESTS: readonly InterestOption[] = [
  { slug: 'reading', label: 'Reading' },
  { slug: 'music', label: 'Music' },
  { slug: 'football', label: 'Football' },
  { slug: 'art', label: 'Art & design' },
  { slug: 'coding', label: 'Coding' },
  { slug: 'environment', label: 'Environment' },
  { slug: 'study-skills', label: 'Study skills' },
  { slug: 'board-games', label: 'Board games' },
];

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
