import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { HA } from '../theme/ha';

// Layout racine — gère uniquement les routes directes du dossier app/.
// Les sous-dossiers (games/, (tabs)/) ont leur propre _layout.tsx.
export default function RootLayout() {
  return (
    <View style={styles.outer}>
      <View style={styles.app}>
        <StatusBar style="dark" />
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {/* games/ est géré par son propre _layout.tsx */}
          <Stack.Screen name="games" options={{ headerShown: false }} />
        </Stack>
      </View>
    </View>
  );
}

// L'app est dessinée pour un téléphone : sur grand écran (web, tablette) elle reste centrée.
const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: HA.sand },
  app: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
});
