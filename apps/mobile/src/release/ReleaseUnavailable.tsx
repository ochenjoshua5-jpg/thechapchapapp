import { StyleSheet, Text, View } from 'react-native';

/** A standalone, fail-closed foundation. It does not read configuration, storage or network. */
export function ReleaseUnavailable() {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>ChapChap is not available yet</Text>
      <Text style={styles.body}>
        Real community access is not ready. No sign-in or feed is available in this build.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 28, backgroundColor: '#FFFFFF' },
  title: { color: '#241A3B', fontSize: 24, fontWeight: '700', marginBottom: 12 },
  body: { color: '#514A61', fontSize: 16, lineHeight: 24 },
});
