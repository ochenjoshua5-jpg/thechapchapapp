import { ShieldCheck, UserRound, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/src/components/Button';
import { safetyRepository } from '@/src/backend/runtime';
import { SafetyFailure } from '@/src/safety/errors';
import type { SafetyRepository, SafetyTarget } from '@/src/safety/types';

type BlockConfirmationProps = {
  visible: boolean;
  target: SafetyTarget | null;
  displayName?: string;
  repository?: SafetyRepository;
  onCancel: () => void;
  onBlocked?: () => void;
};

export function BlockConfirmation({
  visible,
  target,
  displayName,
  repository = safetyRepository,
  onCancel,
  onBlocked,
}: BlockConfirmationProps) {
  const [isBlocking, setIsBlocking] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const block = async () => {
    if (!target || isBlocking) return;
    setIsBlocking(true);
    setFailure(null);
    try {
      await repository.blockTarget(target);
      setBlocked(true);
      onBlocked?.();
    } catch (error) {
      setFailure(error instanceof SafetyFailure
        ? error.message
        : 'This person could not be blocked. Check your connection and try again.');
    } finally {
      setIsBlocking(false);
    }
  };

  const close = () => {
    if (isBlocking) return;
    setBlocked(false);
    setFailure(null);
    onCancel();
  };

  return (
    <Modal animationType="fade" onRequestClose={close} transparent visible={visible}>
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal style={styles.dialog} testID="block-confirmation">
          <Pressable accessibilityLabel="Close block dialog" accessibilityRole="button" onPress={close} style={styles.closeButton}>
            <X color="#716B79" size={20} />
          </Pressable>
          <View style={[styles.icon, blocked && styles.iconSuccess]}>
            {blocked
              ? <ShieldCheck color="#287A65" size={25} />
              : <UserRound color="#7049D8" size={25} />}
          </View>
          <Text accessibilityRole="header" style={styles.title}>
            {blocked ? 'Person blocked' : `Block ${displayName || 'this person'}?`}
          </Text>
          {blocked ? (
            <>
              <Text style={styles.body}>Their content is filtered from Discover and Feed, and blocked connections are unavailable.</Text>
              <Text style={styles.note}>Messaging is not available yet. For urgent help, contact local emergency services or a trusted adult.</Text>
              <Button onPress={close} variant="primary">Done</Button>
            </>
          ) : (
            <>
              <Text style={styles.body}>You will no longer see each other’s eligible community content or connection requests.</Text>
              <Text style={styles.note}>The block is private. It does not send a notification to the other person.</Text>
              {failure ? <Text accessibilityRole="alert" style={styles.error}>{failure}</Text> : null}
              <Button loading={isBlocking} onPress={() => void block()} variant="danger">Block person</Button>
              <Button disabled={isBlocking} onPress={close} variant="secondary">Cancel</Button>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(21, 19, 41, 0.52)',
    flex: 1,
    justifyContent: 'center',
    padding: 22,
  },
  dialog: {
    alignItems: 'stretch',
    backgroundColor: '#FFFFFF',
    borderColor: '#E8E3EE',
    borderRadius: 24,
    borderWidth: 1,
    gap: 13,
    maxWidth: 460,
    padding: 22,
    width: '100%',
  },
  closeButton: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    backgroundColor: '#F4F1F7',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    marginBottom: -9,
    width: 40,
  },
  icon: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#F0EBFB',
    borderRadius: 28,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  iconSuccess: {
    backgroundColor: '#E2F4EC',
  },
  title: {
    color: '#211D2A',
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  body: {
    color: '#686473',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  note: {
    color: '#777280',
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },
  error: {
    color: '#8A273B',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
