import { StyleSheet, Text, View } from 'react-native';

import type { ChatMessage } from '@/src/chat/types';
import { designTokens } from '@/src/theme/tokens';

export type MessageDeliveryState = 'sent' | 'sending' | 'failed';

type MessageBubbleProps = {
  message: ChatMessage;
  isOwnMessage: boolean;
  deliveryState?: MessageDeliveryState;
};

function formatTime(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function MessageBubble({ message, isOwnMessage, deliveryState = 'sent' }: MessageBubbleProps) {
  const stateLabel = deliveryState === 'sending' ? 'Sending…' : deliveryState === 'failed' ? 'Not sent' : null;
  return (
    <View
      accessibilityLabel={`${isOwnMessage ? 'Your message' : 'Message'}. ${message.body}${stateLabel ? `. ${stateLabel}` : ''}`}
      accessible
      style={[styles.row, isOwnMessage ? styles.rowOwn : styles.rowOther]}
      testID={`message-${message.id}`}
    >
      <View style={[styles.messageColumn, isOwnMessage && styles.messageColumnOwn]}>
        <View style={[styles.bubble, isOwnMessage ? styles.bubbleOwn : styles.bubbleOther]}>
          <Text style={styles.body}>{message.body}</Text>
        </View>
        <View style={[styles.metaRow, isOwnMessage && styles.metaRowOwn]}>
          <Text style={styles.time}>{formatTime(message.createdAt)}</Text>
          {stateLabel ? (
            <Text accessibilityLiveRegion={deliveryState === 'failed' ? 'assertive' : 'polite'} style={deliveryState === 'failed' ? styles.failedState : styles.sendingState}>
              {stateLabel}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginVertical: designTokens.spacing.xs,
    width: '100%',
  },
  rowOwn: {
    justifyContent: 'flex-end',
  },
  rowOther: {
    justifyContent: 'flex-start',
  },
  messageColumn: {
    maxWidth: '84%',
  },
  messageColumnOwn: {
    alignItems: 'flex-end',
  },
  bubble: {
    borderRadius: designTokens.radii.card,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
  },
  bubbleOwn: {
    backgroundColor: designTokens.colors.primarySoft,
    borderBottomRightRadius: 6,
  },
  bubbleOther: {
    backgroundColor: designTokens.colors.primarySoft,
    borderBottomLeftRadius: 6,
  },
  body: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 15,
    lineHeight: 22,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    paddingHorizontal: designTokens.spacing.xs,
    paddingTop: designTokens.spacing.xs,
  },
  metaRowOwn: {
    justifyContent: 'flex-end',
  },
  time: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 10,
  },
  sendingState: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 10,
  },
  failedState: {
    color: designTokens.colors.dangerStrong,
    fontSize: 10,
    fontWeight: '700',
  },
});
