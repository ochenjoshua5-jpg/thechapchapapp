import type { CampusOption, CommunityGroup, FictionalMember, InterestOption } from '@/src/backend/types';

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

export const DEMO_GROUPS: readonly CommunityGroup[] = [
  {
    id: 'bweyogerere-study-sprint',
    title: 'Study Sprint Circle',
    summary: 'A friendly space for quiet study goals and sharing reading tips.',
    campusSlug: 'bweyogerere',
    interestSlugs: ['study-skills', 'reading'],
  },
  {
    id: 'bweyogerere-weekend-football',
    title: 'Weekend Football',
    summary: 'Talk formations, favorite teams, and the next friendly match.',
    campusSlug: 'bweyogerere',
    interestSlugs: ['football'],
  },
  {
    id: 'namugongo-creative-corner',
    title: 'Creative Corner',
    summary: 'Share small art ideas, playlists, and creative prompts.',
    campusSlug: 'namugongo',
    interestSlugs: ['art', 'music'],
  },
  {
    id: 'namugongo-board-games',
    title: 'Board Game Break',
    summary: 'Swap easy-to-learn game ideas for a relaxed break.',
    campusSlug: 'namugongo',
    interestSlugs: ['board-games'],
  },
  {
    id: 'lugazi-green-steps',
    title: 'Green Steps Club',
    summary: 'Collect simple ideas for caring for nearby shared spaces.',
    campusSlug: 'lugazi',
    interestSlugs: ['environment', 'art'],
  },
  {
    id: 'lugazi-code-and-create',
    title: 'Code & Create',
    summary: 'Beginner-friendly coding puzzles and project sketches.',
    campusSlug: 'lugazi',
    interestSlugs: ['coding', 'study-skills'],
  },
];

export const DEMO_MEMBERS: readonly FictionalMember[] = [
  {
    id: 'fictional-ari-example',
    displayName: 'Ari Example',
    campusSlug: 'bweyogerere',
    interestSlugs: ['reading', 'coding'],
    groupIds: ['bweyogerere-study-sprint'],
    isFictional: true,
  },
  {
    id: 'fictional-kito-demo',
    displayName: 'Kito Demo',
    campusSlug: 'bweyogerere',
    interestSlugs: ['football', 'music'],
    groupIds: ['bweyogerere-weekend-football'],
    isFictional: true,
  },
  {
    id: 'fictional-lumi-sample',
    displayName: 'Lumi Sample',
    campusSlug: 'namugongo',
    interestSlugs: ['art', 'music'],
    groupIds: ['namugongo-creative-corner'],
    isFictional: true,
  },
  {
    id: 'fictional-nia-example',
    displayName: 'Nia Example',
    campusSlug: 'namugongo',
    interestSlugs: ['reading', 'board-games'],
    groupIds: ['namugongo-board-games'],
    isFictional: true,
  },
  {
    id: 'fictional-ayo-sample',
    displayName: 'Ayo Sample',
    campusSlug: 'lugazi',
    interestSlugs: ['environment', 'art'],
    groupIds: ['lugazi-green-steps'],
    isFictional: true,
  },
  {
    id: 'fictional-zuri-demo',
    displayName: 'Zuri Demo',
    campusSlug: 'lugazi',
    interestSlugs: ['coding', 'study-skills'],
    groupIds: ['lugazi-code-and-create'],
    isFictional: true,
  },
];
