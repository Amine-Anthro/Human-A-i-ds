import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

// Layout racine — gère uniquement les routes directes du dossier app/.
// Les sous-dossiers (games/, (tabs)/) ont leur propre _layout.tsx.
export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="auth" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* games/ est géré par son propre _layout.tsx */}
        <Stack.Screen name="games" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
