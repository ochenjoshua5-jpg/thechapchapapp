import { useCallback, useRef, useState, type RefObject } from 'react';
import type { UgcRepository } from '@/src/ugc/types';
import { UgcFailure } from '@/src/ugc/errors';
import { createIdempotencyKey } from '@/src/ugc/idempotency';
import { describeFailure } from '@/src/components/feed/feedFailure';
import type { ReactionViewState, VoteViewState } from '@/src/components/feed/types';

/** Keep retry keys and pending/locked states per post; never retry a write implicitly. */
export function usePostActions(repository: UgcRepository, isMounted: RefObject<boolean>) {
  const [reactions, setReactions] = useState<Record<string, ReactionViewState>>({});
  const [votes, setVotes] = useState<Record<string, VoteViewState>>({});
  const actionInFlight = useRef(new Set<string>());
  const handleReaction = useCallback(async (postId: string) => {
    const actionKey = `reaction:${postId}`;
    if (actionInFlight.current.has(actionKey)) return;
    const current = reactions[postId];
    if (current?.status === 'saved' || current?.status === 'sending') return;
    const idempotencyKey = current?.idempotencyKey ?? createIdempotencyKey();
    actionInFlight.current.add(actionKey);
    setReactions((items) => ({
      ...items,
      [postId]: { idempotencyKey, status: 'sending' },
    }));
    try {
      await repository.reactToPost({ postId, reactionType: 'support', idempotencyKey });
      if (isMounted.current) {
        setReactions((items) => ({
          ...items,
          [postId]: { idempotencyKey, status: 'saved' },
        }));
      }
    } catch (error) {
      if (!isMounted.current) return;
      if (error instanceof UgcFailure && error.code === 'CONFLICT') {
        setReactions((items) => ({
          ...items,
          [postId]: {
            idempotencyKey,
            status: 'saved',
            message: 'A support reaction was already recorded for this post.',
          },
        }));
      } else {
        const failure = describeFailure(error, 'feed', 'Your reaction could not be saved. You can retry safely.');
        setReactions((items) => ({
          ...items,
          [postId]: { idempotencyKey, status: 'failed', message: failure.message },
        }));
      }
    } finally {
      actionInFlight.current.delete(actionKey);
    }
  }, [isMounted, reactions, repository]);

  const handleVote = useCallback(async (postId: string, optionId: string) => {
    const actionKey = `vote:${postId}`;
    if (actionInFlight.current.has(actionKey)) return;
    const current = votes[postId];
    if (current?.status === 'saved' || current?.status === 'sending' || current?.status === 'locked') return;
    if (current && current.optionId !== optionId) return;
    const idempotencyKey = current?.idempotencyKey ?? createIdempotencyKey();
    actionInFlight.current.add(actionKey);
    setVotes((items) => ({
      ...items,
      [postId]: { optionId, idempotencyKey, status: 'sending' },
    }));
    try {
      await repository.voteInPoll({ postId, optionId, idempotencyKey });
      if (isMounted.current) {
        setVotes((items) => ({
          ...items,
          [postId]: { optionId, idempotencyKey, status: 'saved' },
        }));
      }
    } catch (error) {
      if (!isMounted.current) return;
      if (error instanceof UgcFailure && error.code === 'CONFLICT') {
        setVotes((items) => ({
          ...items,
          [postId]: {
            optionId,
            idempotencyKey,
            status: 'locked',
            message: 'A vote may already be recorded. Poll votes cannot be changed.',
          },
        }));
      } else {
        const failure = describeFailure(error, 'feed', 'Your vote could not be saved. You can retry the same option safely.');
        setVotes((items) => ({
          ...items,
          [postId]: { optionId, idempotencyKey, status: 'failed', message: failure.message },
        }));
      }
    } finally {
      actionInFlight.current.delete(actionKey);
    }
  }, [isMounted, repository, votes]);

  return { reactions, votes, setReactions, setVotes, handleReaction, handleVote };
}
