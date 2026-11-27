import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { strings } from './strings';

export function App() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <StatusBar style="light" />
      <Text accessibilityRole="header" style={styles.title}>
        {strings.title}
      </Text>
      <Text style={styles.subtitle}>{strings.subtitle}</Text>
      <Text style={styles.status}>{strings.status}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#171511' },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
    gap: 12,
  },
  title: { color: '#FFD18A', fontSize: 42, fontWeight: '700' },
  subtitle: { color: '#F4F0E7', fontSize: 20 },
  status: { color: '#C9C1B2', fontSize: 16 },
});
