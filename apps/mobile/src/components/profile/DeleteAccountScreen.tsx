import { AlertTriangle, Check, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { BackendMode } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { TextField } from '@/src/components/TextField';
import { ProfileScreenFrame } from '@/src/components/profile/ProfileScreenFrame';
import { ProfileFailure } from '@/src/profile/errors';
import type { ProfileRepository } from '@/src/profile/types';
import { designTokens } from '@/src/theme/tokens';

const onDeviceDeletionItems = [
  'Your guest session saved on this device',
  'Your profile and preference settings',
  'Your onboarding and consent progress',
  'The campus filter saved on this device',
];

const localDeletionItems = [
  'Your Supabase Auth account and refresh sessions',
  'Your profile, privacy choices, in-app preferences, and onboarding record',
  'Linked posts, connections and notices where database cascade rules apply',
  'Personal milestones derived from your private profile',
];

type DeleteAccountScreenProps = {
  mode: BackendMode;
  repository: ProfileRepository;
  onBack: () => void;
  onDeleted: () => Promise<void> | void;
};

export function DeleteAccountScreen({ mode, repository, onBack, onDeleted }: DeleteAccountScreenProps) {
  const [typedConfirmation, setTypedConfirmation] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const canDelete = typedConfirmation === 'DELETE' && understood && !deleting;

  const deleteAccount = async () => {
    if (!canDelete) return;
    setError(null);
    setDeleting(true);
    try {
      await repository.deleteMyAccount();
      setCompleted(true);
    } catch (caught) {
      setError(caught instanceof ProfileFailure
        ? caught.message
        : 'We could not confirm whether account deletion finished. Try signing in again or contact support before retrying.');
      setDeleting(false);
      return;
    }

    setDeleting(false);
    await onDeleted();
  };

  const deletionItems = mode === 'demo' ? onDeviceDeletionItems : localDeletionItems;

  return (
    <ProfileScreenFrame
      onBack={completed ? undefined : onBack}
      subtitle="Pause here and review what will be removed"
      title="Delete account"
      testID="delete-account-scroll"
    >
      <View style={styles.warningCard}>
        <View style={styles.warningIcon}><AlertTriangle color={designTokens.colors.dangerStrong} size={22} /></View>
        <Text style={styles.warningTitle}>We’ll miss you.</Text>
        <Text style={styles.warningText}>
          {process.env.EXPO_PUBLIC_BACKEND_MODE !== 'supabase' && mode === 'demo'
            ? 'This clears the local demo account from this device. It does not delete or change a Supabase account.'
            : 'This requests permanent deletion of the signed-in account. If the request fails, try again or contact the operator.'}
        </Text>
      </View>

      <View style={styles.scopeCard}>
        <Text accessibilityRole="header" style={styles.scopeHeading}>What this request covers</Text>
        {deletionItems.map((item) => (
          <View key={item} style={styles.scopeRow}>
            <X color={designTokens.colors.dangerStrong} size={17} strokeWidth={2.3} />
            <Text style={styles.scopeText}>{item}</Text>
          </View>
        ))}
        <Text style={styles.scopeFootnote}>
          {process.env.EXPO_PUBLIC_BACKEND_MODE !== 'supabase' && mode === 'demo'
            ? 'The sample catalogue itself stays in the app; it is not personal account data.'
            : 'Storage cleanup and account deletion must succeed before confirmation. Complete erasure of safety records and backups has not been verified.'}
        </Text>
      </View>

      <View style={styles.legalNote}>
        <Text style={styles.legalNoteTitle}>Safety-evidence note</Text>
        <Text style={styles.legalNoteText}>
          Safety reports and audit records may remain linked to identifiers. No retention period or legal exception has been approved; backup deletion has not been verified.
        </Text>
      </View>

      <TextField
        autoCapitalize="characters"
        autoCorrect={false}
        label="Type DELETE to confirm"
        onChangeText={setTypedConfirmation}
        placeholder="DELETE"
        value={typedConfirmation}
      />

      <Pressable
        accessibilityLabel="I understand this action is permanent and cannot be undone"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: understood, disabled: deleting }}
        disabled={deleting}
        onPress={() => setUnderstood((current) => !current)}
        style={styles.checkboxRow}
      >
        <View style={[styles.checkbox, understood && styles.checkboxChecked]}>
          {understood ? <Check color={designTokens.colors.white} size={15} strokeWidth={3} /> : null}
        </View>
        <Text style={styles.checkboxLabel}>I understand this action is permanent and cannot be undone.</Text>
      </Pressable>

      {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
      <Button
        disabled={!canDelete}
        loading={deleting}
        onPress={() => void deleteAccount()}
        style={styles.deleteButton}
        testID="confirm-delete-account"
        variant="danger"
      >
        Delete my account
      </Button>
      <Text style={styles.footer}>If you are unsure, go back. Nothing is deleted until you confirm both steps.</Text>
    </ProfileScreenFrame>
  );
}

const styles = StyleSheet.create({
  warningCard: {
    backgroundColor: designTokens.colors.dangerSurface,
    borderColor: designTokens.colors.dangerBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.lg,
  },
  warningIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.dangerSurface,
    borderRadius: designTokens.radii.card,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  warningTitle: {
    color: designTokens.colors.dangerStrong,
    fontSize: 21,
    fontWeight: '800',
  },
  warningText: {
    color: designTokens.colors.foreground,
    fontSize: 14,
    lineHeight: 21,
  },
  scopeCard: {
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.borderSubtle,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.lg,
  },
  scopeHeading: {
    color: designTokens.colors.foregroundStrong,
    fontSize: 15,
    fontWeight: '700',
  },
  scopeRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
  },
  scopeText: {
    color: designTokens.colors.foreground,
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  scopeFootnote: {
    borderTopColor: designTokens.colors.borderSubtle,
    borderTopWidth: StyleSheet.hairlineWidth,
    color: designTokens.colors.mutedStrong,
    fontSize: 12,
    lineHeight: 18,
    paddingTop: designTokens.spacing.sm,
  },
  legalNote: {
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.xs,
    padding: designTokens.spacing.md,
  },
  legalNoteTitle: {
    color: designTokens.colors.foreground,
    fontSize: 13,
    fontWeight: '700',
  },
  legalNoteText: {
    color: designTokens.colors.foreground,
    fontSize: 12,
    lineHeight: 18,
  },
  checkboxRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 55,
    paddingVertical: designTokens.spacing.xs,
  },
  checkbox: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.border,
    borderRadius: designTokens.radii.small,
    borderWidth: 1.5,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  checkboxChecked: {
    backgroundColor: designTokens.colors.primaryBorder,
    borderColor: designTokens.colors.primaryBorder,
  },
  checkboxLabel: {
    color: designTokens.colors.foreground,
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  deleteButton: {
    minHeight: 54,
  },
  errorText: {
    color: designTokens.colors.dangerStrong,
    fontSize: 13,
    lineHeight: 20,
  },
  footer: {
    color: designTokens.colors.mutedStrong,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
