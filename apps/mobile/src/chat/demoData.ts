import { DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import { DEMO_SAFETY_PEOPLE } from '@/src/safety/demoData';
import type { ChatMessage } from '@/src/chat/types';

export type DemoChatFixture = {
  conversationId: string;
  peerUserId: string;
  displayName: string;
  campusLabel: string;
  memberUserIds: readonly string[];
  connectionStatus: 'accepted';
  messages: readonly ChatMessage[];
};

const ariUserId = DEMO_SAFETY_PEOPLE[0].userId;
const kitoUserId = DEMO_SAFETY_PEOPLE[1].userId;
const niaUserId = DEMO_SAFETY_PEOPLE[2].userId;

/** Fictional conversations only. A fixture is visible only after its Mukwano is accepted. */
export const DEMO_CHAT_FIXTURES: readonly DemoChatFixture[] = [
  {
    conversationId: '00000000-0000-4000-8000-000013000001',
    peerUserId: ariUserId,
    displayName: 'Ari Example',
    campusLabel: 'Bweyogerere',
    memberUserIds: [DEMO_USER_ID, ariUserId],
    connectionStatus: 'accepted',
    messages: [
      {
        id: '00000000-0000-4000-8000-000013000101',
        conversationId: '00000000-0000-4000-8000-000013000001',
        senderUserId: ariUserId,
        body: 'Hi! Are you joining the study circle after class?',
        createdAt: '2026-11-29T09:38:00.000Z',
      },
      {
        id: '00000000-0000-4000-8000-000013000102',
        conversationId: '00000000-0000-4000-8000-000013000001',
        senderUserId: DEMO_USER_ID,
        body: 'Yes, I will bring my reading notes. See you there!',
        createdAt: '2026-11-29T09:42:00.000Z',
      },
    ],
  },
  {
    conversationId: '00000000-0000-4000-8000-000013000002',
    peerUserId: kitoUserId,
    displayName: 'Kito Sample',
    campusLabel: 'Lugazi',
    memberUserIds: [DEMO_USER_ID, kitoUserId],
    connectionStatus: 'accepted',
    messages: [],
  },
  {
    conversationId: '00000000-0000-4000-8000-000013000003',
    peerUserId: niaUserId,
    displayName: 'Nia Demo',
    campusLabel: 'Namugongo',
    memberUserIds: [DEMO_USER_ID, niaUserId],
    connectionStatus: 'accepted',
    messages: [
      {
        id: '00000000-0000-4000-8000-000013000301',
        conversationId: '00000000-0000-4000-8000-000013000003',
        senderUserId: niaUserId,
        body: 'I found a nice set of beginner coding puzzles for the club.',
        createdAt: '2026-11-28T14:12:00.000Z',
      },
    ],
  },
];

export const DEMO_CHAT_FIRST_MESSAGE_NUMBER = 130400;
export const DEMO_CHAT_MAX_MESSAGE_LENGTH = 500;
export const DEMO_CHAT_MAX_MESSAGES_PER_CONVERSATION = 500;
