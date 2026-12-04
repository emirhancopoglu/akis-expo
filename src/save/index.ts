import AsyncStorage from '@react-native-async-storage/async-storage';

// The whole game state is one JSON blob, written at the end of each day
// (GDD: "Kayıt: gün sonunda tek bir JSON dosyası").
const SAVE_KEY = 'akis.save.v1';

export type HiddenStats = {
  sadakat: number;
  vicdan: number;
  para: number;
  yanki: number;
};

export type GameSave = {
  version: 1;
  day: number;
  savings: number;
  stats: HiddenStats;
  flags: string[];
  launches: number;
};

export const newSave = (): GameSave => ({
  version: 1,
  day: 1,
  savings: 0,
  stats: { sadakat: 0, vicdan: 0, para: 0, yanki: 0 },
  flags: [],
  launches: 0,
});

export async function loadSave(): Promise<GameSave | null> {
  const raw = await AsyncStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as GameSave;
    return data.version === 1 ? data : null;
  } catch {
    return null;
  }
}

export async function writeSave(save: GameSave): Promise<void> {
  await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

export async function clearSave(): Promise<void> {
  await AsyncStorage.removeItem(SAVE_KEY);
}
