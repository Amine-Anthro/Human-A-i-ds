import { Platform } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { getToken, clearAuth } from './storage';

// URL de base de l'API.
// - EXPO_PUBLIC_API_URL si elle est définie (obligatoire pour un build de production) :
//   elle est figée dans le bundle au moment du build. Ex. EXPO_PUBLIC_API_URL=https://api.human-aids.org
// - Dev web : localhost:5100 (le navigateur tourne sur la même machine que l'API).
// - Dev mobile (Expo Go) : on récupère l'IP du serveur Metro via Constants.expoConfig.hostUri
//   (ex: "192.168.1.42:8081"), c'est forcément une IP que le téléphone sait joindre
//   puisqu'il l'utilise déjà pour télécharger le bundle JS. Plus besoin de coder une IP en dur.
//   Pré-requis backend : écouter sur 0.0.0.0:5100 (pas localhost) + firewall ouvert sur 5100.
const debuggerHost = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
const DEV_URL = Platform.OS === 'web' ? 'http://localhost:5100' : `http://${debuggerHost}:5100`;

const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') || (__DEV__ ? DEV_URL : null);

const TIMEOUT_MS = 15_000;

// Un 401 sur ces routes veut dire "mauvais identifiants", pas "session expirée".
const PUBLIC_AUTH_PATHS = ['/api/auth/login', '/api/auth/register', '/api/auth/guest'];

// Wrapper fetch avec JWT automatique dans le header Authorization.
async function apiFetch(path: string, options: RequestInit = {}) {
  if (!BASE_URL) throw new Error("L'adresse du serveur n'est pas configurée (EXPO_PUBLIC_API_URL).");

  const token = await getToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  // Sans délai maximum, une connexion perdue laisserait un chargement infini à l'écran
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...options, headers, signal: controller.signal });
  } catch {
    throw new Error('Serveur injoignable. Vérifie ta connexion et réessaie.');
  } finally {
    clearTimeout(timer);
  }

  // 401 → token expiré ou user supprimé (ex: base réseedée en dev).
  // On purge le storage pour forcer un retour à l'écran d'auth côté UI,
  // au lieu de laisser l'utilisateur bloqué sur "Impossible de charger…".
  if (response.status === 401 && !PUBLIC_AUTH_PATHS.includes(path)) {
    // Un nouveau token a pu être enregistré entre-temps (invité → compte complet) :
    // la réponse d'une ancienne requête ne doit pas déconnecter la nouvelle session.
    if ((await getToken()) === token) {
      await clearAuth();
      // Pas '/' : depuis les onglets, cette adresse désigne l'accueil, on y resterait bloqué.
      router.replace('/onboarding');
    }
    throw new Error('Ta session a expiré. Reconnecte-toi.');
  }

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message ?? `Le serveur a répondu par une erreur (${response.status}).`);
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

  // Suppression définitive. Mot de passe requis, sauf pour un compte invité.
  deleteAccount: (password?: string) =>
    apiFetch('/api/auth/delete-account', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
};

// ── Daily Challenges ──────────────────────────────────────────────────────────

export const challengesApi = {
  getToday: () => apiFetch('/api/daily-challenges'),

  getWordleInfo: () => apiFetch('/api/daily-challenges/wordle'),

  // date = jour de la partie affichée : refusé si le mot a changé depuis (minuit UTC)
  guessWordle: (guess: string, date: string) =>
    apiFetch('/api/daily-challenges/wordle/guess', {
      method: 'POST',
      body: JSON.stringify({ guess, date }),
    }),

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
  getContributions: (id: number) => apiFetch(`/api/ongs/${id}/contributions`),
};

export const preferencesApi = {
  get: () => apiFetch('/api/preferences/'),
  set: (themeIds: number[], causeId: number | null) =>
    apiFetch('/api/preferences/', {
      method: 'POST',
      body: JSON.stringify({ themeIds, causeId }),
    }),
};
