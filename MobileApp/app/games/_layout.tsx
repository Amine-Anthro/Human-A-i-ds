import { Stack } from 'expo-router';

// Layout pour les mini-jeux — Stack avec header simple et bouton retour vers "Défis"
export default function GamesLayout() {
  return (
    <Stack>
      <Stack.Screen name="quiz" options={{ title: 'Quiz', headerBackTitle: 'Défis' }} />
      <Stack.Screen name="wordle" options={{ title: 'Wordle', headerBackTitle: 'Défis' }} />
      <Stack.Screen name="memory" options={{ title: 'Memory', headerBackTitle: 'Défis' }} />
    </Stack>
  );
}
