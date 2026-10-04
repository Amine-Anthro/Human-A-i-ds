import { Platform } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { getToken, clearAuth } from './storage';

// URL de base de l'API.
// - Prod : URL publique HTTPS figée dans le bundle au moment du build.
// - Dev web : localhost:5100 (le navigateur tourne sur la même machine que l'API).
// - Dev mobile (Expo Go) : on récupère l'IP du serveur Metro via Constants.expoConfig.hostUri
//   (ex: "192.168.1.42:8081"), c'est forcément une IP que le téléphone sait joindre
//   puisqu'il l'utilise déjà pour télécharger le bundle JS. Plus besoin de coder une IP en dur.
//   Pré-requis backend : écouter sur 0.0.0.0:5100 (pas localhost) + firewall ouvert sur 5100.
const PROD_URL = 'https://api.humanitarian-app.com'; // TODO: à remplacer le jour du déploiement
const debuggerHost = Constants.expoConfig?.hostUri?.split(':')[0];

const BASE_URL = !__DEV__
  ? PROD_URL
  : Platform.OS === 'web'
    ? 'http://localhost:5100'
    : `http://${debuggerHost}:5100`;

// Wrapper fetch avec JWT automatique dans le header Authorization.
async function apiFetch(path: string, options: RequestInit = {}) {
  const token = await getToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  // 401 → token expiré ou user supprimé (ex: base réseedée en dev).
  // On purge le storage pour forcer un retour à l'écran d'auth côté UI,
  // au lieu de laisser l'utilisateur bloqué sur "Impossible de charger…".
  // Exception : /api/auth/* (login/register/guest) — un 401 y est normal
  // (mauvais mot de passe), on ne casse pas l'auth en cours.
  if (response.status === 401 && !path.startsWith('/api/auth/')) {
    await clearAuth();
    // Renvoie sur la racine qui redirige vers /onboarding ou /auth
    // selon qu'il y a un token. Ici, plus de token → /onboarding.
    router.replace('/');
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(error.message ?? `HTTP ${response.status}`);
  }

  // 204 No Content — pas de body à parser
  if (response.status === 204) return null;

  return response.json();
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export const authApi = {
  register: (username: string, email: string, password: string) =>
    apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    }),

  login: (email: string, password: string) =>
    apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  guest: () =>
    apiFetch('/api/auth/guest', { method: 'POST' }),

  migrate: (guestToken: string, username: string, email: string, password: string) =>
    apiFetch('/api/auth/migrate', {
      method: 'POST',
      body: JSON.stringify({ guestToken, username, email, password }),
    }),
};

// ── Daily Challenges ──────────────────────────────────────────────────────────

export const challengesApi = {
  getToday: () => apiFetch('/api/daily-challenges'),

  getWordleInfo: () => apiFetch('/api/daily-challenges/wordle'),

  guessWordle: (guess: string) =>
    apiFetch('/api/daily-challenges/wordle/guess', {
      method: 'POST',
      body: JSON.stringify({ guess }),
    }),

  // Appelé après 6 tentatives ratées pour révéler le mot du jour
  getWordleSolution: () => apiFetch('/api/daily-challenges/wordle/solution'),

  getMemoryCards: () => apiFetch('/api/daily-challenges/memory'),

  complete: (type: 'quiz' | 'wordle' | 'memory', adType: 'banner' | 'rewarded_video' = 'banner') =>
    apiFetch(`/api/daily-challenges/${type}/complete`, {
      method: 'POST',
      body: JSON.stringify({ adType }),
    }),
};

// ── Quiz ──────────────────────────────────────────────────────────────────────

export const quizApi = {
  getThemes: () => apiFetch('/api/quiz/themes'),

  startSession: () =>
    apiFetch('/api/quiz/session/start', { method: 'POST' }),

  completeSession: (sessionId: number, answers: { questionId: number; selectedAnswerText: string }[]) =>
    apiFetch(`/api/quiz/session/${sessionId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
};

// ── Streak ────────────────────────────────────────────────────────────────────

export const streakApi = {
  get: () => apiFetch('/api/streak/'),
  checkIn: () => apiFetch('/api/streak/checkin', { method: 'POST' }),
};

// ── Impact ────────────────────────────────────────────────────────────────────

export const impactApi = {
  get: () => apiFetch('/api/user/impact'),
  getHistory: () => apiFetch('/api/user/impact/history'),
};

// ── ONG / Préférences ─────────────────────────────────────────────────────────

export const ongApi = {
  getAll: () => apiFetch('/api/ongs'),
};

export const preferencesApi = {
  get: () => apiFetch('/api/preferences/'),
  set: (themeIds: number[], causeId: number | null) =>
    apiFetch('/api/preferences/', {
      method: 'POST',
      body: JSON.stringify({ themeIds, causeId }),
    }),
};
