import type { CampusOption, InterestOption } from '@/src/backend/types';

/**
 * Neutral catalogue used by production and demo builds alike. These are the real campus and
 * interest options accepted by the server (see the onboarding and profile RPC allow-lists).
 * Keep this module free of fixture data, people, or demo identifiers.
 */
export const CAMPUS_OPTIONS: readonly CampusOption[] = [
  { slug: 'bweyogerere', label: 'Bweyogerere' },
  { slug: 'namugongo', label: 'Namugongo' },
  { slug: 'lugazi', label: 'Lugazi' },
];

export const INTEREST_OPTIONS: readonly InterestOption[] = [
  { slug: 'reading', label: 'Reading' },
  { slug: 'music', label: 'Music' },
  { slug: 'football', label: 'Football' },
  { slug: 'art', label: 'Art & design' },
  { slug: 'coding', label: 'Coding' },
  { slug: 'environment', label: 'Environment' },
  { slug: 'study-skills', label: 'Study skills' },
  { slug: 'board-games', label: 'Board games' },
];
