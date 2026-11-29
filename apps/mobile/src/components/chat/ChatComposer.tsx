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
        placeholderTextColor="#868191"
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
        <ArrowUp color="#FFFFFF" size={20} strokeWidth={2.8} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-end',
    backgroundColor: '#FFFFFF',
    borderColor: '#EAE5F2',
    borderRadius: 28,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    padding: 7,
  },
  input: {
    backgroundColor: '#F0EBFF',
    borderRadius: 22,
    color: designTokens.provisional.colors.foreground,
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    maxHeight: 100,
    minHeight: 44,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  sendButton: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.primary,
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    minHeight: 48,
    width: 48,
  },
  sendButtonDisabled: {
    backgroundColor: '#C6BEDD',
  },
  pressed: {
    opacity: 0.8,
  },
});
