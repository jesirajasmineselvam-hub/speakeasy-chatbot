import type { AppSettings, ChatSession, SavedWord } from '../types';

const KEYS = {
  sessions: 'speakeasy_sessions_v1',
  activeSessionId: 'speakeasy_active_session_v1',
  savedWords: 'speakeasy_saved_words_v1',
  settings: 'speakeasy_settings_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  level: 'intermediate',
  levelSelected: false,
  showTips: false,
  pace: 'normal',
  voice: 'Kore',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function loadSessions(): ChatSession[] {
  const data = readJson<ChatSession[]>(KEYS.sessions, []);
  return Array.isArray(data) ? data : [];
}

export function saveSessions(sessions: ChatSession[]): void {
  writeJson(KEYS.sessions, sessions);
}

export function loadActiveSessionId(): string | null {
  try {
    return window.localStorage.getItem(KEYS.activeSessionId);
  } catch {
    return null;
  }
}

export function saveActiveSessionId(id: string): void {
  try {
    window.localStorage.setItem(KEYS.activeSessionId, id);
  } catch {
    // Ignore storage errors.
  }
}

export function loadSavedWords(): SavedWord[] {
  const data = readJson<SavedWord[]>(KEYS.savedWords, []);
  return Array.isArray(data) ? data : [];
}

export function saveSavedWords(words: SavedWord[]): void {
  writeJson(KEYS.savedWords, words);
}

export function loadSettings(): AppSettings {
  const stored = readJson<Partial<AppSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
  };
}

export function saveSettings(settings: AppSettings): void {
  writeJson(KEYS.settings, settings);
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / 86_400_000);

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  if (diffDays === 1) return 'Yesterday';
  if (diffDays > 1 && diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'long' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}
