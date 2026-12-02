import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { backendRepository } from '@/src/backend/runtime';
import type { BackendMode } from '@/src/backend/types';
import { BackendModeBanner } from '@/src/components/BackendModeBanner';
import { ChapHeader } from '@/src/components/ChapHeader';
import { designTokens } from '@/src/theme/tokens';

type AppShellProps = {
  title: string;
  subtitle?: string;
  backendMode?: BackendMode;
  children: ReactNode;
};

export function AppShell({ title, subtitle, backendMode = backendRepository.mode, children }: AppShellProps) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ChapHeader title={title} subtitle={subtitle} />
      {backendMode === 'demo' ? <BackendModeBanner mode={backendMode} /> : null}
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
