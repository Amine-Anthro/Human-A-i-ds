import { useState } from 'react';
import {
  View, Text, StyleSheet, Pressable,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { authApi } from '../services/api';
import { saveToken, saveUser } from '../services/storage';
import { HA, haFonts } from '../theme/ha';
import {
  HAShell, HALogo, HAButton, HAEyebrow, HATitle, Italic,
  HAInput, HAErrorBanner,
} from '../components/ha';

type Mode = 'login' | 'register';

// Auth screen — boards 06 (login) & 07 (register) from the design bundle.
// One unified screen with a mode toggle, since the design only differs in the
// title, the username field, and the primary CTA label.
export default function Auth() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [username, setUsername] = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');

  const isReg = mode === 'register';

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password) { setError('Merci de remplir tous les champs.'); return; }
    if (isReg && !username.trim()) { setError("Merci de choisir un nom d'utilisateur."); return; }

    setLoading(true);
    try {
      const data = isReg
        ? await authApi.register(username.trim(), email.trim(), password)
        : await authApi.login(email.trim(), password);

      await saveToken(data.token);
      await saveUser({ id: data.userId, username: data.username, email: data.email, isGuest: data.isGuest });
      // L'onboarding fait choisir ONG et thèmes, et passe directement à l'accueil si c'est déjà fait
      router.replace('/onboarding');
    } catch (err: any) {
      setError(err.message ?? 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setLoading(true);
    try {
      const data = await authApi.guest();
      await saveToken(data.token);
      await saveUser({ id: data.userId, isGuest: true, guestToken: data.guestToken });
      router.replace('/onboarding');
    } catch (err: any) {
      setError(err.message ?? 'Impossible de créer un compte invité.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: HA.sand }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <HAShell scroll>
        {/* Top row : back arrow + small wordmark */}
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.canGoBack() ? router.back() : router.replace('/onboarding')}
            accessibilityRole="button" accessibilityLabel="Retour" hitSlop={12}
          >
            <Text style={styles.back}>←</Text>
          </Pressable>
          <HALogo size={16}/>
        </View>

        <View style={{ marginTop: 28 }}>
          <HAEyebrow>{isReg ? 'Créer un compte' : 'Bon retour'}</HAEyebrow>
          <HATitle size={32} style={{ marginTop: 6 }}>
            {isReg
              ? <>Rejoins la <Italic>communauté</Italic>.</>
              : <>Se <Italic>reconnecter</Italic>.</>
            }
          </HATitle>
        </View>

        {error && <View style={{ marginTop: 18 }}><HAErrorBanner message={error}/></View>}

        <View style={{ marginTop: 22, gap: 14 }}>
          {isReg && (
            <HAInput
              label="Nom d'utilisateur"
              value={username}
              onChangeText={setUsername}
              placeholder="ex. celestine_84"
              autoComplete="username-new"
            />
          )}
          <HAInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            placeholder="ex. nom@mail.fr"
            autoComplete="email"
          />
          <HAInput
            label="Mot de passe"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            autoComplete={isReg ? 'new-password' : 'current-password'}
          />

          {isReg && (
            <Text style={styles.passwordHint}>8 caractères minimum, avec une minuscule et un chiffre.</Text>
          )}
        </View>

        <View style={{ flex: 1, minHeight: 24 }}/>

        <HAButton onPress={handleSubmit} loading={loading}>
          {isReg ? 'Créer mon compte' : 'Se connecter'}
        </HAButton>

        {/* "ou" separator */}
        <View style={styles.separator}>
          <View style={styles.separatorLine}/>
          <Text style={styles.separatorText}>ou</Text>
          <View style={styles.separatorLine}/>
        </View>

        <HAButton variant="ghost" onPress={handleGuest} loading={loading}>
          Continuer sans compte
        </HAButton>

        <Pressable onPress={() => { setError(null); setMode(isReg ? 'login' : 'register'); }}
          disabled={loading}
          style={{ marginTop: 14, paddingVertical: 6 }}>
          <Text style={styles.switchText}>
            {isReg ? 'Déjà un compte ? ' : 'Pas encore de compte ? '}
            <Text style={styles.switchAccent}>
              {isReg ? 'Se connecter' : "S'inscrire"}
            </Text>
          </Text>
        </Pressable>
      </HAShell>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { fontSize: 22, color: HA.brown, fontFamily: haFonts.body },

  passwordHint: { fontSize: 12.5, color: HA.mu, fontFamily: haFonts.body },

  separator: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  separatorLine: { flex: 1, height: 1, backgroundColor: 'rgba(44,26,14,0.15)' },
  separatorText: { fontSize: 12, color: HA.mu, fontFamily: haFonts.body },

  switchText: {
    textAlign: 'center', fontSize: 12.5, color: HA.mu,
    lineHeight: 19, fontFamily: haFonts.body,
  },
  switchAccent: { color: HA.terra, fontWeight: '600' },
});
