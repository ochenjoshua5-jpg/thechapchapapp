import { ChevronRight, UserRound } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ChatConversationSummary } from '@/src/chat/types';
import { designTokens } from '@/src/theme/tokens';

type ChatListRowProps = {
  conversation: ChatConversationSummary;
  onPress: () => void;
};

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]?.toUpperCase() ?? '').join('');
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function ChatListRow({ conversation, onPress }: ChatListRowProps) {
  return (
    <Pressable
      accessibilityHint="Opens a private conversation with an accepted synthetic demo connection."
      accessibilityLabel={`Conversation with ${conversation.displayName}${conversation.hasUnread ? ', unread' : ''}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={`conversation-${conversation.conversationId}`}
    >
      <View accessible={false} style={styles.avatar}>
        {conversation.displayName ? <Text style={styles.avatarText}>{initials(conversation.displayName)}</Text> : <UserRound color="#7049D8" size={20} />}
      </View>
      <View style={styles.copy}>
        <View style={styles.nameRow}>
          <Text numberOfLines={1} style={styles.name}>{conversation.displayName}</Text>
          <Text style={styles.campus}>{conversation.campusLabel}</Text>
        </View>
        <Text numberOfLines={1} style={styles.preview}>
          {conversation.latestMessagePreview ?? 'No messages yet. Open the conversation to begin.'}
        </Text>
      </View>
      <View style={styles.trailing}>
        <Text style={styles.time}>{formatTime(conversation.updatedAt)}</Text>
        {conversation.hasUnread ? <View accessibilityLabel="Unread conversation" style={styles.unreadDot} /> : <ChevronRight color="#9B96A7" size={17} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomColor: '#F0EDF5',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 11,
    minHeight: 84,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  pressed: {
    backgroundColor: '#F8F5FF',
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#EEE8FF',
    borderColor: '#DCD0FF',
    borderRadius: 25,
    borderWidth: 1,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  avatarText: {
    color: '#6944CE',
    fontSize: 13,
    fontWeight: '800',
  },
  copy: {
    flex: 1,
    gap: 6,
    minWidth: 0,
  },
  nameRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  name: {
    color: designTokens.provisional.colors.foreground,
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  campus: {
    backgroundColor: '#F2EEFF',
    borderRadius: 10,
    color: '#62508E',
    fontSize: 10,
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  preview: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 17,
  },
  trailing: {
    alignItems: 'flex-end',
    gap: 10,
    minWidth: 38,
  },
  time: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 10,
  },
  unreadDot: {
    backgroundColor: designTokens.verified.colors.primary,
    borderRadius: 5,
    height: 9,
    width: 9,
  },
});
