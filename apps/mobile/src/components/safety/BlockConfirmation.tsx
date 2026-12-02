import { ShieldCheck, UserRound, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/src/components/Button';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { safetyRepository } from '@/src/backend/runtime';
import { SafetyFailure } from '@/src/safety/errors';
import type { SafetyRepository, SafetyTarget } from '@/src/safety/types';
import { designTokens } from '@/src/theme/tokens';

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
  const reduceMotion = useReducedMotion();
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
    <Modal animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={close} transparent visible={visible}>
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal style={styles.dialog} testID="block-confirmation">
          <Pressable accessibilityLabel="Close block dialog" accessibilityRole="button" onPress={close} style={styles.closeButton}>
            <X color={designTokens.colors.mutedStrong} size={20} />
          </Pressable>
          <View style={[styles.icon, blocked && styles.iconSuccess]}>
            {blocked
              ? <ShieldCheck color={designTokens.colors.success} size={25} />
              : <UserRound color={designTokens.colors.primaryStrong} size={25} />}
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
    backgroundColor: designTokens.colors.scrim,
    flex: 1,
    justifyContent: 'center',
    padding: designTokens.spacing.xxl,
  },
  dialog: {
    alignItems: 'stretch',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.borderSubtle,
    borderRadius: designTokens.radii.large,
    borderWidth: 1,
    gap: designTokens.spacing.md,
    maxWidth: 460,
    padding: designTokens.spacing.xxl,
    width: '100%',
  },
  closeButton: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    backgroundColor: designTokens.colors.surfaceSubtle,
    borderRadius: designTokens.radii.card,
    height: designTokens.dimensions.iconButtonSize,
    justifyContent: 'center',
    marginBottom: -9,
    width: designTokens.dimensions.iconButtonSize,
  },
  icon: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.large,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  iconSuccess: {
    backgroundColor: designTokens.colors.successSurface,
  },
  title: {
    color: designTokens.colors.foregroundStrong,
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  body: {
    color: designTokens.colors.mutedStrong,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  note: {
    color: designTokens.colors.mutedStrong,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },
  error: {
    color: designTokens.colors.dangerStrong,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
