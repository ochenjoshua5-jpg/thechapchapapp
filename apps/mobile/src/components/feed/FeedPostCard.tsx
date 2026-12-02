import { Flag } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CampusFeedItem } from '@/src/ugc/types';
import type { ReactionViewState, VoteViewState } from '@/src/components/feed/types';
import { PollCard } from '@/src/components/feed/PollCard';
import { designTokens } from '@/src/theme/tokens';

type FeedPostCardProps = {
  post: CampusFeedItem;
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
          <Text style={styles.authorName}>Campus community</Text>
          <Text style={styles.timestamp}>{formatPostTime(post.createdAt)}</Text>
        </View>
        <Pressable
          accessibilityHint="Opens reporting options for this post."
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
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.lg,
    shadowColor: designTokens.colors.shadow,
    shadowOffset: designTokens.elevation.offsetLarge,
    shadowOpacity: designTokens.elevation.shadowOpacitySubtle,
    shadowRadius: designTokens.elevation.shadowRadiusLarge,
    elevation: designTokens.elevation.card,
  },
  authorRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.large,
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
    gap: designTokens.spacing.xs,
  },
  authorName: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '700',
  },
  timestamp: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
  },
  reportButton: {
    alignItems: 'center',
    borderRadius: designTokens.radii.large,
    height: designTokens.dimensions.iconButtonSize,
    justifyContent: 'center',
    marginRight: -4,
    width: designTokens.dimensions.iconButtonSize,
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
    gap: designTokens.spacing.md,
    justifyContent: 'space-between',
  },
  supportButton: {
    alignItems: 'center',
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    minWidth: 112,
    paddingHorizontal: designTokens.spacing.md,
  },
  supportButtonSaved: {
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
  },
  supportIcon: {
    color: designTokens.colors.mutedStrong,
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
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.pill,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: designTokens.spacing.md,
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
    color: designTokens.colors.dangerStrong,
    fontSize: 12,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.8,
  },
});
