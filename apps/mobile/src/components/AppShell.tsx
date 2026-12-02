import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChapHeader } from '@/src/components/ChapHeader';
import { designTokens } from '@/src/theme/tokens';

type AppShellProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export function AppShell({ title, subtitle, children }: AppShellProps) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ChapHeader title={title} subtitle={subtitle} />
      <View style={styles.content}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: designTokens.provisional.colors.canvas,
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: designTokens.provisional.dimensions.screenInset,
    paddingVertical: designTokens.provisional.dimensions.contentGap,
  },
});
