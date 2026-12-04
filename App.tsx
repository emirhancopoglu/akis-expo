import {
  PixelifySans_400Regular,
  PixelifySans_500Medium,
  PixelifySans_600SemiBold,
  PixelifySans_700Bold,
  useFonts,
} from '@expo-google-fonts/pixelify-sans';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { economy, LAST_DAY } from './src/data';
import { initAudio, startLoop } from './src/engine/audio';
import { DayClose, isEvicted } from './src/engine/economy';
import { ShiftResult } from './src/engine/shift';
import { GameSave, loadSave, newSave, writeSave } from './src/save';
import BulletinScreen from './src/screens/BulletinScreen';
import DayEndScreen from './src/screens/DayEndScreen';
import GameOverScreen, { GameOverReason } from './src/screens/GameOverScreen';
import NightScreen, { NightOutcome } from './src/screens/NightScreen';
import ShiftScreen from './src/screens/ShiftScreen';
import { colors } from './src/theme';

// GDD day loop: morning bulletin, shift, day end, night. Saved once per finished day.
type Phase =
  | { name: 'bulletin' }
  | { name: 'shift'; run: number }
  | { name: 'dayEnd'; result: ShiftResult }
  | { name: 'night'; close: DayClose }
  | { name: 'over'; reason: GameOverReason };

const freshSave = () => newSave(economy.start_savings);

async function loadOrStart(): Promise<GameSave> {
  const s = await loadSave();
  return s && s.day <= LAST_DAY ? s : freshSave();
}

export default function App() {
  const [fontsLoaded] = useFonts({
    PixelifySans_400Regular,
    PixelifySans_500Medium,
    PixelifySans_600SemiBold,
    PixelifySans_700Bold,
  });
  const [save, setSave] = useState<GameSave | null>(null);
  const [phase, setPhase] = useState<Phase>({ name: 'bulletin' });

  // GDD: it always rains.
  useEffect(() => {
    initAudio().then(() => startLoop('rain', 0.35));
  }, []);

  useEffect(() => {
    loadOrStart().then((s) => setSave({ ...s, launches: s.launches + 1 }));
  }, []);

  const endShift = useCallback((result: ShiftResult) => {
    setPhase(result.endReason === 'fired' ? { name: 'over', reason: 'fired' } : { name: 'dayEnd', result });
  }, []);

  const toNight = (close: DayClose) => {
    setPhase(isEvicted(close.family) ? { name: 'over', reason: 'evicted' } : { name: 'night', close });
  };

  const sleep = async (close: DayClose, night: NightOutcome) => {
    if (!save) return;
    const next: GameSave = {
      ...save,
      day: save.day + 1,
      savings: close.savings,
      family: close.family,
      stats: {
        sadakat: close.stats.sadakat + night.stats.sadakat,
        vicdan: close.stats.vicdan + night.stats.vicdan,
        para: close.savings,
        yanki: close.stats.yanki + night.stats.yanki,
      },
      flags: [...new Set([...close.flags, ...night.flags])],
      lastWarnings: close.warnings,
    };
    await writeSave(next);
    setSave(next);
    setPhase(next.day > LAST_DAY ? { name: 'over', reason: 'demo_end' } : { name: 'bulletin' });
  };

  const restart = async (reason: GameOverReason) => {
    if (!save) return;
    // Fired or evicted: reopen the last saved day. Demo end: start over.
    const s = reason === 'demo_end' ? { ...freshSave(), launches: save.launches } : await loadOrStart();
    if (reason === 'demo_end') await writeSave(s);
    setSave(s);
    setPhase({ name: 'bulletin' });
  };

  if (!fontsLoaded || !save) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {phase.name === 'bulletin' ? (
        <BulletinScreen
          day={save.day}
          lastWarnings={save.lastWarnings}
          onStart={() => setPhase({ name: 'shift', run: Date.now() })}
        />
      ) : phase.name === 'shift' ? (
        <ShiftScreen key={phase.run} day={save.day} onEnd={endShift} />
      ) : phase.name === 'dayEnd' ? (
        <DayEndScreen save={save} result={phase.result} onContinue={toNight} />
      ) : phase.name === 'night' ? (
        <NightScreen
          day={save.day}
          flags={phase.close.flags}
          motherHealth={phase.close.family.motherHealth}
          onSleep={(n) => sleep(phase.close, n)}
        />
      ) : (
        <GameOverScreen
          reason={phase.reason}
          day={phase.reason === 'demo_end' ? LAST_DAY : save.day}
          onRestart={() => restart(phase.reason)}
        />
      )}
    </SafeAreaProvider>
  );
}
