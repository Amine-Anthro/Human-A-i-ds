import AsyncStorage from '@react-native-async-storage/async-storage';

// Clés de stockage local (token JWT + infos utilisateur)
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

export const getToken = () => AsyncStorage.getItem(TOKEN_KEY);

export const saveToken = (token: string) => AsyncStorage.setItem(TOKEN_KEY, token);

export const removeToken = () => AsyncStorage.removeItem(TOKEN_KEY);

export const getUser = async () => {
  const raw = await AsyncStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
};

export const saveUser = (user: object) =>
  AsyncStorage.setItem(USER_KEY, JSON.stringify(user));

export const clearAuth = () =>
  Promise.all([AsyncStorage.removeItem(TOKEN_KEY), AsyncStorage.removeItem(USER_KEY)]);
