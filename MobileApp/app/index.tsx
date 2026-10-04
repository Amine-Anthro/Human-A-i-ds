import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View, Text } from 'react-native';
import { getToken } from '../services/storage';
import { HA, haFonts } from '../theme/ha';
import { HALogo } from '../components/ha';

// Splash + entry point. Matches design board 01 — the warm sand background with
// the giant saffron € mark and 3 loading dots, while we read the auth token
// to decide where to route the user.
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

  return (
    <View style={{
      flex: 1, backgroundColor: HA.sand,
      alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22,
    }}>
      {/* Giant euro mark — the visual centerpiece of the splash */}
      <Text style={{
        fontFamily: haFonts.serif, fontSize: 180, color: HA.saffron,
        lineHeight: 180, marginBottom: 24,
      }}>€</Text>

      <HALogo size={26}/>

      <Text style={{
        marginTop: 16, fontSize: 13, color: HA.mu,
        letterSpacing: 1, textTransform: 'uppercase', fontFamily: haFonts.body,
      }}>
        Chaque clic change une vie
      </Text>

      {/* Three dots — first one terra, the others muted, no animation needed */}
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 24 }}>
        {[0, 1, 2].map(i => (
          <View key={i} style={{
            width: 6, height: 6, borderRadius: 3,
            backgroundColor: i === 0 ? HA.terra : 'rgba(44,26,14,0.2)',
          }}/>
        ))}
      </View>

      <Text style={{
        position: 'absolute', bottom: 24,
        fontSize: 11, color: HA.mu, fontFamily: haFonts.body,
      }}>
        v 1.0 · made with care
      </Text>
    </View>
  );
}
