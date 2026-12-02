import { StyleSheet, Text, View } from 'react-native';

import type { BackendMode } from '@/src/backend/types';
import { designTokens } from '@/src/theme/tokens';

type BackendModeBannerProps = {
  mode: BackendMode;
};

export function BackendModeBanner({ mode }: BackendModeBannerProps) {
  if (mode === 'unavailable') {
    return null;
  }

  const isDemo = mode === 'demo';
  const isHosted = mode === 'supabase';

  return (
    <View accessibilityLiveRegion="polite" style={[styles.banner, isDemo ? styles.demo : styles.local]}>
      <Text style={styles.title}>{isDemo ? 'DEMO MODE · SYNTHETIC FIXTURES' : isHosted ? 'SUPABASE · PROTOTYPE' : 'LOCAL SUPABASE · SYNTHETIC CATALOGUE'}</Text>
      <Text style={styles.message}>
        {isDemo
          ? 'Offline sample content only. Names and groups are fictional, not real students.'
          : isHosted ? 'Hosted project configured. This prototype is not approved for real student data.' : 'This local database contains sample content only. No real student accounts are included.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderBottomWidth: 1,
    paddingHorizontal: designTokens.provisional.dimensions.screenInset,
    paddingVertical: 9,
  },
  demo: {
    backgroundColor: '#F0EBFF',
    borderBottomColor: '#D8CCFF',
  },
  local: {
    backgroundColor: '#EAF8F5',
    borderBottomColor: '#B7E8DD',
  },
  title: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  message: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
});
