import { StyleSheet, Text, View } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

/** A visible gate rather than an answer surface: open replies are not moderated yet. */
export function DailyQuestionCard() {
  return (
    <View style={styles.card} testID="daily-question-card">
      <View style={styles.eyebrowRow}>
        <View style={styles.iconBubble}>
          <Text accessibilityElementsHidden style={styles.questionMark}>?</Text>
        </View>
        <Text style={styles.eyebrow}>DAILY QUESTION</Text>
        <Text style={styles.pausedBadge}>PAUSED</Text>
      </View>
      <Text accessibilityRole="header" style={styles.title}>Open answers are paused</Text>
      <Text style={styles.description}>
        Questions with public free-text replies will return when a review process is operating.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#F1EDFF',
    borderColor: '#E5DEFF',
    borderRadius: 20,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  eyebrowRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  iconBubble: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.white,
    borderRadius: 17,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  questionMark: {
    color: designTokens.verified.colors.primary,
    fontSize: 19,
    fontWeight: '800',
  },
  eyebrow: {
    color: designTokens.verified.colors.primary,
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  pausedBadge: {
    backgroundColor: '#FFF0E9',
    borderRadius: 999,
    color: '#8D4B37',
    fontSize: 9,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  title: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 17,
    fontWeight: '700',
  },
  description: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
});
