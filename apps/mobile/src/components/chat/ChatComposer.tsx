import { ArrowUp } from 'lucide-react-native';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { designTokens } from '@/src/theme/tokens';

type ChatComposerProps = {
  value: string;
  onChangeText: (value: string) => void;
  onSend: () => void;
  sending: boolean;
};

export function ChatComposer({ value, onChangeText, onSend, sending }: ChatComposerProps) {
  const canSend = value.trim().length > 0 && !sending;
  return (
    <View style={styles.container}>
      <TextInput
        accessibilityLabel="Type a text message"
        editable={!sending}
        maxLength={500}
        multiline
        onChangeText={onChangeText}
        placeholder="Write a message…"
        placeholderTextColor={designTokens.colors.muted}
        returnKeyType="default"
        style={styles.input}
        testID="chat-composer-input"
        value={value}
      />
      <Pressable
        accessibilityLabel={sending ? 'Sending message' : 'Send message'}
        accessibilityRole="button"
        accessibilityState={{ busy: sending, disabled: !canSend }}
        disabled={!canSend}
        onPress={onSend}
        style={({ pressed }) => [styles.sendButton, !canSend && styles.sendButtonDisabled, pressed && canSend && styles.pressed]}
      >
        <ArrowUp color={designTokens.colors.white} size={20} strokeWidth={2.8} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-end',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.large,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.sm,
  },
  input: {
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.large,
    color: designTokens.provisional.colors.foreground,
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    maxHeight: 100,
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.lg,
    paddingVertical: designTokens.spacing.md,
  },
  sendButton: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.primary,
    borderRadius: designTokens.radii.large,
    height: 48,
    justifyContent: 'center',
    minHeight: 48,
    width: 48,
  },
  sendButtonDisabled: {
    backgroundColor: designTokens.colors.surfaceMuted,
  },
  pressed: {
    opacity: 0.8,
  },
});
