import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { getToken } from '../services/storage';

// Point d'entrée de l'app.
// Redirige vers l'onboarding (première fois) ou les tabs (déjà connecté).
export default function Index() {
  const router = useRouter();

  useEffect(() => {
    const redirect = async () => {
      const token = await getToken();
      if (token) {
        router.replace('/(tabs)');
      } else {
        router.replace('/onboarding');
      }
    };
    redirect();
  }, []);

  // Écran de chargement pendant la vérification du token
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" />
    </View>
  );
}
