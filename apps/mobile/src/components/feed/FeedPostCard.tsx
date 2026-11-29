import { Flag } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CampusFeedItem } from '@/src/ugc/types';
import type { ReactionViewState, VoteViewState } from '@/src/components/feed/types';
import { PollCard } from '@/src/components/feed/PollCard';
import { designTokens } from '@/src/theme/tokens';

type FeedPostCardProps = {
  post: CampusFeedItem;
  isDemoSample: boolean;
  reaction?: ReactionViewState;
  vote?: VoteViewState;
  onReact: (postId: string) => void;
  onVote: (postId: string, optionId: string) => void;
  onReport: (post: CampusFeedItem) => void;
};

function formatPostTime(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Recently';
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function FeedPostCard({
  post,
  isDemoSample,
  reaction,
  vote,
  onReact,
  onVote,
  onReport,
}: FeedPostCardProps) {
  const reactionSaved = reaction?.status === 'saved';
  const reactionLabel = reactionSaved
    ? 'Support saved'
    : reaction?.status === 'failed'
      ? 'Retry support'
      : 'Support post';

  return (
    <View style={styles.card} testID={`feed-post-${post.id}`}>
      <View style={styles.authorRow}>
        <View accessible={false} style={styles.avatar}>
          <Text style={styles.avatarLetter}>C</Text>
        </View>
        <View style={styles.authorCopy}>
          <View style={styles.authorTitleRow}>
            <Text style={styles.authorName}>Campus community</Text>
            {isDemoSample ? <Text style={styles.sampleBadge}>SAMPLE</Text> : null}
          </View>
          <Text style={styles.timestamp}>{formatPostTime(post.createdAt)}</Text>
        </View>
        <Pressable
          accessibilityHint="Opens information about reporting. This prototype does not send reports."
          accessibilityLabel="Report post"
          accessibilityRole="button"
          hitSlop={6}
          onPress={() => onReport(post)}
          style={({ pressed }) => [styles.reportButton, pressed && styles.pressed]}
          testID={`report-post-${post.id}`}
        >
          <Flag color={designTokens.provisional.colors.mutedForeground} size={18} strokeWidth={2} />
        </Pressable>
      </View>

      {post.kind === 'poll' ? (
        <PollCard post={post} voteState={vote} onVote={(optionId) => onVote(post.id, optionId)} />
      ) : (
        <Text style={styles.body}>{post.body}</Text>
      )}

      <View accessible={false} style={styles.divider} />
      <View style={styles.actions}>
        <Pressable
          accessibilityHint={reactionSaved
            ? 'Your support reaction has been saved and cannot be toggled off here.'
            : 'Sends one support reaction to this approved post.'}
          accessibilityLabel={reactionLabel}
          accessibilityRole="button"
          accessibilityState={{
            disabled: reactionSaved || reaction?.status === 'sending',
            busy: reaction?.status === 'sending',
            selected: reactionSaved,
          }}
          disabled={reactionSaved || reaction?.status === 'sending'}
          focusable={reactionSaved !== true && reaction?.status !== 'sending'}
          onPress={() => onReact(post.id)}
          style={({ pressed }) => [
            styles.supportButton,
            reactionSaved && styles.supportButtonSaved,
            pressed && !reactionSaved && reaction?.status !== 'sending' && styles.pressed,
          ]}
          testID={`support-post-${post.id}`}
        >
          <Text accessibilityElementsHidden style={[styles.supportIcon, reactionSaved && styles.supportIconSaved]}>
            {reactionSaved ? '♥' : '♡'}
          </Text>
          <Text style={[styles.supportLabel, reactionSaved && styles.supportLabelSaved]}>
            {reactionSaved ? 'Supported' : 'Support'}
          </Text>
        </Pressable>
        <View
          accessibilityLabel="Public replies are paused until moderation is operational"
          accessible
          style={styles.repliesGate}
        >
          <Text style={styles.repliesGateText}>Replies paused</Text>
        </View>
      </View>
      {reaction?.status === 'sending' ? (
        <Text accessibilityLiveRegion="polite" style={styles.actionFeedback}>Saving your reaction…</Text>
      ) : null}
      {reaction?.message ? (
        <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.actionError}>
          {reaction.message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: '#F0EDF7',
    borderRadius: 20,
    borderWidth: 1,
    gap: 14,
    padding: 16,
    shadowColor: '#2C1B62',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 2,
  },
  authorRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#EAE5FF',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  avatarLetter: {
    color: designTokens.verified.colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  authorCopy: {
    flex: 1,
    gap: 3,
  },
  authorTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  authorName: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '700',
  },
  sampleBadge: {
    backgroundColor: '#F0ECFF',
    borderRadius: 999,
    color: designTokens.verified.colors.primary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  timestamp: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
  },
  reportButton: {
    alignItems: 'center',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    marginRight: -4,
    width: 44,
  },
  body: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 16,
    lineHeight: 24,
  },
  divider: {
    backgroundColor: designTokens.verified.colors.divider,
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  supportButton: {
    alignItems: 'center',
    borderColor: '#EAE5FF',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 112,
    paddingHorizontal: 14,
  },
  supportButtonSaved: {
    backgroundColor: '#F1EDFF',
    borderColor: '#D3C7FF',
  },
  supportIcon: {
    color: '#7562A9',
    fontSize: 19,
    lineHeight: 22,
  },
  supportIconSaved: {
    color: designTokens.verified.colors.primary,
  },
  supportLabel: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 13,
    fontWeight: '600',
  },
  supportLabelSaved: {
    color: designTokens.verified.colors.primary,
  },
  repliesGate: {
    alignItems: 'center',
    backgroundColor: '#F8F7FB',
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 13,
  },
  repliesGateText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
  },
  actionFeedback: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
  },
  actionError: {
    color: '#A22E45',
    fontSize: 12,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.8,
  },
});
