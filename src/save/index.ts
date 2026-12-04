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

export type FamilyState = {
  /** 3 İyi, 2 Yorgun, 1 Hasta, 0 Ağır hasta. Mother is chronically ill. */
  motherHealth: number;
  /** Consecutive days the rent went unpaid. */
  rentDebtDays: number;
  hungry: boolean;
  cold: boolean;
  schoolMissed: boolean;
};

export type GameSave = {
  version: 2;
  /** The day the player is about to play. */
  day: number;
  savings: number;
  stats: HiddenStats;
  flags: string[];
  family: FamilyState;
  /** Warnings taken on the previous day, for Halis Bey's morning note. */
  lastWarnings: number;
  /** Decisions that matched ÖZGE's suggestion, out of all she suggested. */
  ozgeAgree: number;
  ozgeTotal: number;
  /** Times the player overruled ÖZGE with a reason (GDD secret ending needs 20+). */
  objections: number;
  /** Times the player let a post stand that the rules said to remove. */
  mercy: number;
  launches: number;
};

const progressDefaults = { ozgeAgree: 0, ozgeTotal: 0, objections: 0, mercy: 0 };

export const newSave = (startSavings = 20): GameSave => ({
  version: 2,
  day: 1,
  savings: startSavings,
  stats: { sadakat: 0, vicdan: 0, para: 0, yanki: 0 },
  flags: [],
  family: { motherHealth: 2, rentDebtDays: 0, hungry: false, cold: false, schoolMissed: false },
  lastWarnings: 0,
  ...progressDefaults,
  launches: 0,
});

export async function loadSave(): Promise<GameSave | null> {
  const raw = await AsyncStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as GameSave;
    // Saves from older prototype builds are dropped rather than migrated.
    // Fields added after a save was written get their defaults.
    return data.version === 2 ? { ...progressDefaults, ...data } : null;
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
