/** A campus-visible peer; no photo, bio, age, pronouns, presence, or engagement data is returned. */
export type CommunityConnectionCandidate = {
  userId: string;
  displayName: string;
};

/** Private relationship projection for one of the caller's own connections or requests. */
export type CommunityConnectionEntry = {
  requestId: string;
  userId: string;
  displayName: string;
  createdAt: string;
};

export type CommunityConnectionSnapshot = {
  accepted: CommunityConnectionEntry[];
  incoming: CommunityConnectionEntry[];
  outgoing: CommunityConnectionEntry[];
  candidates: CommunityConnectionCandidate[];
};

export type CommunityConnectionStatus = 'pending' | 'accepted' | 'rejected';

export type CommunityConnectionResult = {
  requestId: string;
  status: CommunityConnectionStatus;
  idempotent: boolean;
};

export type CommunityConnectionsRepository = {
  getConnections(): Promise<CommunityConnectionSnapshot>;
  requestConnection(input: { targetUserId: string; idempotencyKey: string }): Promise<CommunityConnectionResult>;
  acceptRequest(input: { requestId: string; idempotencyKey: string }): Promise<CommunityConnectionResult>;
  rejectRequest(input: { requestId: string; idempotencyKey: string }): Promise<CommunityConnectionResult>;
};
