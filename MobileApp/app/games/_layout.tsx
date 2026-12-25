import { Stack } from 'expo-router';
import { HA, haFonts } from '../../theme/ha';

// Layout pour les mini-jeux — Stack avec header simple et bouton retour vers "Défis"
export default function GamesLayout() {
  return (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: HA.sand },
      headerTintColor: HA.brown,
      headerTitleStyle: { fontFamily: haFonts.serif },
      headerShadowVisible: false,
      contentStyle: { backgroundColor: HA.sand },
    }}>
      {/* Le quiz a sa propre barre (croix + progression) */}
      <Stack.Screen name="quiz" options={{ title: 'Quiz', headerShown: false }} />
      <Stack.Screen name="wordle" options={{ title: 'Wordle', headerBackTitle: 'Défis' }} />
      <Stack.Screen name="memory" options={{ title: 'Memory', headerBackTitle: 'Défis' }} />
    </Stack>
  );
}
