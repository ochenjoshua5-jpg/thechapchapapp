import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { designTokens } from '@/src/theme/tokens';

type HeaderAction = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

type ProfileScreenFrameProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onBack?: () => void;
  headerAction?: HeaderAction;
  testID?: string;
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
};

export function ProfileScreenFrame({
  title,
  subtitle,
  children,
  onBack,
  headerAction,
  testID,
  keyboardShouldPersistTaps = 'handled',
}: ProfileScreenFrameProps) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        {onBack ? (
          <Pressable
            accessibilityLabel="Go back"
            accessibilityRole="button"
            onPress={onBack}
            style={styles.backButton}
          >
            <ChevronLeft color={designTokens.provisional.colors.foreground} size={23} strokeWidth={2.1} />
          </Pressable>
        ) : null}
        <View style={styles.headerCopy}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {headerAction ? (
          <Pressable
            accessibilityLabel={headerAction.loading ? 'Saving' : headerAction.label}
            accessibilityRole="button"
            accessibilityState={{ disabled: headerAction.disabled || headerAction.loading, busy: headerAction.loading }}
            disabled={headerAction.disabled || headerAction.loading}
            onPress={headerAction.onPress}
            style={[styles.headerAction, (headerAction.disabled || headerAction.loading) && styles.headerActionDisabled]}
          >
            <Text style={styles.headerActionText}>{headerAction.loading ? 'Saving…' : headerAction.label}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.headerDivider} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardArea} testID="profile-keyboard-avoiding">
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          showsVerticalScrollIndicator={false}
          testID={testID}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  keyboardArea: { flex: 1 },
  safeArea: {
    backgroundColor: designTokens.colors.primaryWash,
    flex: 1,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    minHeight: 66,
    paddingHorizontal: designTokens.spacing.lg,
    paddingVertical: designTokens.spacing.sm,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.large,
    height: designTokens.dimensions.iconButtonSize,
    justifyContent: 'center',
    width: designTokens.dimensions.iconButtonSize,
  },
  headerCopy: {
    flex: 1,
    gap: designTokens.spacing.xxs,
  },
  title: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 21,
    fontWeight: '700',
  },
  subtitle: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 17,
  },
  headerAction: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.primary,
    borderRadius: designTokens.radii.large,
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    minWidth: 72,
    paddingHorizontal: designTokens.spacing.lg,
  },
  headerActionText: {
    color: designTokens.verified.colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  headerActionDisabled: {
    opacity: 0.5,
  },
  headerDivider: {
    backgroundColor: designTokens.verified.colors.divider,
    height: StyleSheet.hairlineWidth,
  },
  scrollContent: {
    gap: designTokens.spacing.lg,
    paddingBottom: designTokens.spacing.xxxxl,
    paddingHorizontal: designTokens.spacing.lg,
    paddingTop: designTokens.spacing.lg,
  },
});
