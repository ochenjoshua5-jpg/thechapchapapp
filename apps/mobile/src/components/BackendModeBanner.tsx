import { StyleSheet, Text, View } from 'react-native';
import type { BackendMode } from '@/src/backend/types';

type BackendModeBannerProps = { mode: BackendMode };

export function BackendModeBanner({ mode }: BackendModeBannerProps) {
  if (mode !== 'demo') return null;
  return (
    <View style={styles.container}>
      <Text accessibilityLabel="Demo mode, sample content" style={styles.pill}>Demo · sample content</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'flex-end', paddingHorizontal: 16, paddingTop: 4 },
  pill: { backgroundColor: '#F0EBFF', borderRadius: 20, color: '#4B368B', fontSize: 11, fontWeight: '700', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 4 },
});
