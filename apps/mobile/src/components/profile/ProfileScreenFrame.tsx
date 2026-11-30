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

import type { BackendMode } from '@/src/backend/types';
import { BackendModeBanner } from '@/src/components/BackendModeBanner';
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
  mode: BackendMode;
  children: ReactNode;
  onBack?: () => void;
  headerAction?: HeaderAction;
  testID?: string;
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
};

export function ProfileScreenFrame({
  title,
  subtitle,
  mode,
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
      <BackendModeBanner mode={mode} />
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
    backgroundColor: '#FBF9FF',
    flex: 1,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    minHeight: 66,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: '#F2EEFF',
    borderRadius: 24,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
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
    borderRadius: 22,
    justifyContent: 'center',
    minHeight: 42,
    minWidth: 72,
    paddingHorizontal: 15,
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
    gap: 16,
    paddingBottom: 38,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
});
