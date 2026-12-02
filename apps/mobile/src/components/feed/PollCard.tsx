import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CampusFeedItem } from '@/src/ugc/types';
import type { VoteViewState } from '@/src/components/feed/types';
import { designTokens } from '@/src/theme/tokens';

type PollCardProps = {
  post: CampusFeedItem;
  voteState?: VoteViewState;
  onVote: (optionId: string) => void;
};

export function PollCard({ post, voteState, onVote }: PollCardProps) {
  const voteLocked = voteState?.status === 'sending'
    || voteState?.status === 'saved'
    || voteState?.status === 'locked';

  return (
    <View style={styles.container}>
      <Text style={styles.question}>{post.body}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Poll options" style={styles.options}>
        {post.options.map((option) => {
          const checked = voteState?.optionId === option.id && voteState.status === 'saved';
          const retryingThisOption = voteState?.optionId === option.id && voteState.status === 'failed';
          const disabled = voteLocked || Boolean(voteState && !retryingThisOption && !checked);
          const label = checked
            ? `You voted for ${option.text}`
            : retryingThisOption
              ? `Retry vote for ${option.text}`
              : `Vote for ${option.text}`;

          return (
            <Pressable
              key={option.id}
              accessibilityHint={checked
                ? 'Your vote is saved. Poll totals are not displayed.'
                : 'Select this option. A poll vote cannot be changed.'}
              accessibilityLabel={label}
              accessibilityRole="radio"
              accessibilityState={{ checked, disabled, busy: voteState?.status === 'sending' }}
              disabled={disabled}
              focusable={!disabled}
              onPress={() => onVote(option.id)}
              style={({ pressed }) => [
                styles.option,
                checked && styles.optionSelected,
                disabled && !checked && styles.optionDisabled,
                pressed && !disabled && styles.optionPressed,
              ]}
              testID={`poll-option-${post.id}-${option.id}`}
            >
              <View accessible={false} style={[styles.radio, checked && styles.radioSelected]}>
                {checked ? <View style={styles.radioDot} /> : null}
              </View>
              <Text style={[styles.optionLabel, checked && styles.optionLabelSelected]}>{option.text}</Text>
              {checked ? <Text accessibilityElementsHidden style={styles.check}>✓</Text> : null}
            </Pressable>
          );
        })}
      </View>
      {voteState?.status === 'saved' ? (
        <Text accessibilityLiveRegion="polite" style={styles.feedback}>
          Your vote is recorded. Poll totals are not shared in this feed.
        </Text>
      ) : null}
      {voteState?.status === 'sending' ? (
        <Text accessibilityLiveRegion="polite" style={styles.feedback}>Saving your vote…</Text>
      ) : null}
      {voteState?.message ? (
        <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.error}>
          {voteState.message}
        </Text>
      ) : null}
      {!voteState ? <Text style={styles.note}>Choose one option. Votes cannot be changed.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: designTokens.spacing.md,
  },
  question: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 25,
  },
  options: {
    gap: designTokens.spacing.sm,
  },
  option: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 50,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
  },
  optionSelected: {
    backgroundColor: designTokens.colors.primarySoft,
    borderColor: designTokens.verified.colors.primary,
  },
  optionDisabled: {
    opacity: 0.64,
  },
  optionPressed: {
    opacity: 0.78,
  },
  radio: {
    alignItems: 'center',
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1.5,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  radioSelected: {
    borderColor: designTokens.verified.colors.primary,
  },
  radioDot: {
    backgroundColor: designTokens.verified.colors.primary,
    borderRadius: designTokens.radii.small,
    height: 11,
    width: 11,
  },
  optionLabel: {
    color: designTokens.provisional.colors.foreground,
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
  optionLabelSelected: {
    fontWeight: '700',
  },
  check: {
    color: designTokens.verified.colors.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  note: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 17,
  },
  feedback: {
    color: designTokens.verified.colors.primary,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  error: {
    color: designTokens.colors.dangerStrong,
    fontSize: 13,
    lineHeight: 19,
  },
});
