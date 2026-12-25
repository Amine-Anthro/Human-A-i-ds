import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Stockage local du token JWT et des infos utilisateur (dont le guestToken, secret).
// - iOS / Android : Keychain / Keystore chiffré, via expo-secure-store.
// - Web : pas d'équivalent dans le navigateur, on reste sur AsyncStorage (localStorage).
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

const isNative = Platform.OS !== 'web';

async function getItem(key: string): Promise<string | null> {
  if (!isNative) return AsyncStorage.getItem(key);

  const value = await SecureStore.getItemAsync(key);
  if (value !== null) return value;

  // Versions précédentes : la valeur était en clair dans AsyncStorage → on la déplace
  const legacy = await AsyncStorage.getItem(key);
  if (legacy !== null) {
    await SecureStore.setItemAsync(key, legacy);
    await AsyncStorage.removeItem(key);
  }
  return legacy;
}

const setItem = (key: string, value: string) =>
  isNative ? SecureStore.setItemAsync(key, value) : AsyncStorage.setItem(key, value);

async function removeItem(key: string) {
  if (isNative) await SecureStore.deleteItemAsync(key);
  await AsyncStorage.removeItem(key);
}

export const getToken = () => getItem(TOKEN_KEY);

export const saveToken = (token: string) => setItem(TOKEN_KEY, token);

export const getUser = async () => {
  const raw = await getItem(USER_KEY);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null; // Valeur corrompue : on fait comme si elle n'existait pas
  }
};

export const saveUser = (user: object) => setItem(USER_KEY, JSON.stringify(user));

export const clearAuth = () => Promise.all([removeItem(TOKEN_KEY), removeItem(USER_KEY)]);
