import AsyncStorage from '@react-native-async-storage/async-storage';

// Player preferences, kept apart from the save so a new game does not reset them.
const KEY = 'akis.settings.v1';

export type Settings = {
  /** Decision sounds, jingles, the cough. */
  sound: boolean;
  /** Background music, the radio included. */
  music: boolean;
  /** Rain. */
  ambience: boolean;
  haptics: boolean;
};

const defaults: Settings = { sound: true, music: true, ambience: true, haptics: true };

let current: Settings = { ...defaults };
const listeners = new Set<(s: Settings) => void>();

/** Read synchronously by the audio and haptics helpers on every call. */
export const settings = () => current;

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) current = { ...defaults, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    // Unreadable settings fall back to the defaults.
  }
  return current;
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  current = { ...current, ...patch };
  listeners.forEach((l) => l(current));
  await AsyncStorage.setItem(KEY, JSON.stringify(current));
  return current;
}

export function onSettingsChange(listener: (s: Settings) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
