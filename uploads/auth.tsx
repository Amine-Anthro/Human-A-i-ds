import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { authApi } from '../services/api';
import { saveToken, saveUser } from '../services/storage';

type Mode = 'login' | 'register';

export default function Auth() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [loading, setLoading] = useState(false);
  // Bannière d'erreur visible dans l'UI : Alert.alert() n'est pas supporté
  // par react-native-web → il faut afficher les erreurs dans le rendu.
  const [error, setError] = useState<string | null>(null);

  // Champs du formulaire
  const [username, setUsername] = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');

  // Soumission login ou register
  const handleSubmit = async () => {
    setError(null);
    if (!email || !password) {
      setError('Merci de remplir tous les champs.');
      return;
    }
    if (mode === 'register' && !username) {
      setError("Merci de choisir un nom d'utilisateur.");
      return;
    }

    setLoading(true);
    try {
      const data = mode === 'register'
        ? await authApi.register(username, email, password)
        : await authApi.login(email, password);

      await saveToken(data.token);
      await saveUser({ id: data.userId, username: data.username, email: data.email, isGuest: false });
      router.replace('/(tabs)');
    } catch (err: any) {
      setError(err.message ?? 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  // Connexion en tant qu'invité — aucune saisie requise
  const handleGuest = async () => {
    setError(null);
    setLoading(true);
    try {
      const data = await authApi.guest();
      await saveToken(data.token);
      await saveUser({ id: data.userId, isGuest: true, guestToken: data.guestToken });
      router.replace('/(tabs)');
    } catch (err: any) {
      setError(err.message ?? 'Impossible de créer un compte invité.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>
          {mode === 'login' ? 'Se connecter' : "S'inscrire"}
        </Text>

        {/* Bannière d'erreur — Alert.alert() ne fonctionne pas sur web */}
        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        )}

        {/* Champ username — uniquement en mode register */}
        {mode === 'register' && (
          <TextInput
            style={styles.input}
            placeholder="Nom d'utilisateur"
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
          />
        )}

        <TextInput
          style={styles.input}
          placeholder="Email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={styles.input}
          placeholder="Mot de passe"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {/* Bouton principal */}
        <TouchableOpacity
          style={styles.buttonPrimary}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>
                {mode === 'login' ? 'Connexion' : 'Créer un compte'}
              </Text>
          }
        </TouchableOpacity>

        {/* Basculer entre login et register */}
        <TouchableOpacity onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
          <Text style={styles.switchText}>
            {mode === 'login'
              ? "Pas encore de compte ? S'inscrire"
              : 'Déjà un compte ? Se connecter'}
          </Text>
        </TouchableOpacity>

        <View style={styles.separator}>
          <View style={styles.separatorLine} />
          <Text style={styles.separatorText}>ou</Text>
          <View style={styles.separatorLine} />
        </View>

        {/* Continuer sans compte */}
        <TouchableOpacity
          style={styles.buttonGuest}
          onPress={handleGuest}
          disabled={loading}
        >
          <Text style={styles.buttonGuestText}>Continuer sans compte</Text>
        </TouchableOpacity>

        <Text style={styles.guestNote}>
          Ton historique sera sauvegardé — tu pourras créer un compte plus tard.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  buttonPrimary: {
    backgroundColor: '#2e7d32',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  switchText: {
    color: '#2e7d32',
    textAlign: 'center',
    fontSize: 14,
    marginTop: 4,
  },
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#ddd',
  },
  separatorText: {
    marginHorizontal: 12,
    color: '#999',
    fontSize: 14,
  },
  buttonGuest: {
    borderWidth: 1.5,
    borderColor: '#2e7d32',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonGuestText: {
    color: '#2e7d32',
    fontWeight: '600',
    fontSize: 16,
  },
  guestNote: {
    color: '#999',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  errorBanner: {
    backgroundColor: '#fdecea',
    borderLeftWidth: 4,
    borderLeftColor: '#c62828',
    padding: 12,
    borderRadius: 8,
    marginBottom: 4,
  },
  errorBannerText: {
    color: '#c62828',
    fontSize: 14,
    fontWeight: '600',
  },
});
