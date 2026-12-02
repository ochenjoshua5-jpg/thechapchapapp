import { Check, LockKeyhole } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

const palette = {
  foreground: designTokens.colors.foreground,
  muted: designTokens.colors.muted,
  primary: designTokens.colors.primary,
  border: designTokens.colors.borderSubtle,
  surface: designTokens.colors.surface,
  lilac: designTokens.colors.primarySoft,
};

type SurfaceCardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function SurfaceCard({ children, style, testID }: SurfaceCardProps) {
  return <View style={[styles.card, style]} testID={testID}>{children}</View>;
}

export function SectionHeading({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={styles.sectionHeading}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      {detail ? <Text style={styles.sectionDetail}>{detail}</Text> : null}
    </View>
  );
}

export function InterestOption({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.interest, selected && styles.interestSelected]}
    >
      {selected ? <Check color={palette.surface} size={14} strokeWidth={2.6} /> : null}
      <Text style={[styles.interestText, selected && styles.interestTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function ChoiceButton({
  label,
  description,
  selected,
  onPress,
  disabled = false,
}: {
  label: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={description ? `${label}. ${description}` : label}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected, disabled && styles.switchDisabled]}
    >
      <View style={styles.choiceCopy}>
        <Text style={[styles.choiceTitle, selected && styles.choiceTitleSelected]}>{label}</Text>
        {description ? <Text style={styles.choiceDescription}>{description}</Text> : null}
      </View>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
    </Pressable>
  );
}

export function PreferenceSwitch({
  title,
  description,
  value,
  onChange,
  disabled = false,
  testID,
}: {
  title: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={title}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={styles.preferenceRow}
      testID={testID}
    >
      <View style={styles.preferenceCopy}>
        <Text style={styles.preferenceTitle}>{title}</Text>
        <Text style={styles.preferenceDescription}>{description}</Text>
      </View>
      <View style={[styles.switchTrack, value && styles.switchTrackOn, disabled && styles.switchDisabled]}>
        <View style={[styles.switchThumb, value && styles.switchThumbOn]} />
      </View>
    </Pressable>
  );
}

export function PrivateNote({ children }: { children: ReactNode }) {
  return (
    <View style={styles.privateNote}>
      <View style={styles.privateIcon}>
        <LockKeyhole color={palette.primary} size={17} />
      </View>
      <Text style={styles.privateNoteText}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.lg,
  },
  sectionHeading: {
    gap: designTokens.spacing.xs,
    marginBottom: -7,
    marginTop: designTokens.spacing.xs,
  },
  sectionTitle: {
    color: palette.foreground,
    fontSize: 16,
    fontWeight: '700',
  },
  sectionDetail: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  interest: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.xs,
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.md,
  },
  interestSelected: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  interestText: {
    color: palette.foreground,
    fontSize: 13,
    fontWeight: '600',
  },
  interestTextSelected: {
    color: palette.surface,
  },
  choice: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderColor: palette.border,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    justifyContent: 'space-between',
    minHeight: 64,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
  },
  choiceSelected: {
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: palette.primary,
  },
  choiceCopy: {
    flex: 1,
    gap: designTokens.spacing.xxs,
  },
  choiceTitle: {
    color: palette.foreground,
    fontSize: 14,
    fontWeight: '600',
  },
  choiceTitleSelected: {
    color: palette.primary,
  },
  choiceDescription: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  radio: {
    alignItems: 'center',
    borderColor: designTokens.colors.border,
    borderRadius: designTokens.radii.control,
    borderWidth: 1.5,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  radioSelected: {
    borderColor: palette.primary,
  },
  radioDot: {
    backgroundColor: palette.primary,
    borderRadius: designTokens.radii.small,
    height: 10,
    width: 10,
  },
  preferenceRow: {
    alignItems: 'center',
    borderBottomColor: designTokens.colors.borderSubtle,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 70,
    paddingVertical: designTokens.spacing.sm,
  },
  preferenceCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  preferenceTitle: {
    color: palette.foreground,
    fontSize: 14,
    fontWeight: '600',
  },
  preferenceDescription: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  switchTrack: {
    backgroundColor: designTokens.colors.surfaceMuted,
    borderRadius: designTokens.radii.control,
    height: 28,
    justifyContent: 'center',
    paddingHorizontal: designTokens.spacing.xs,
    width: 50,
  },
  switchTrackOn: {
    backgroundColor: palette.primary,
  },
  switchDisabled: {
    opacity: 0.55,
  },
  switchThumb: {
    backgroundColor: palette.surface,
    borderRadius: designTokens.radii.control,
    height: 22,
    width: 22,
  },
  switchThumbOn: {
    alignSelf: 'flex-end',
  },
  privateNote: {
    alignItems: 'flex-start',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.md,
  },
  privateIcon: {
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: designTokens.radii.card,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  privateNoteText: {
    color: designTokens.colors.foreground,
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
