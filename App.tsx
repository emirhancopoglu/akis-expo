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

import { LAST_DAY } from './src/data';
import { collectEffects, ShiftResult } from './src/engine/shift';
import { GameSave, loadSave, newSave, writeSave } from './src/save';
import BulletinScreen from './src/screens/BulletinScreen';
import DayResultScreen from './src/screens/DayResultScreen';
import ShiftScreen from './src/screens/ShiftScreen';
import { colors } from './src/theme';

// One game day: morning bulletin, then the shift, then the day-end summary.
type Phase = { name: 'bulletin' } | { name: 'shift'; run: number } | { name: 'result'; result: ShiftResult };

export default function App() {
  const [fontsLoaded] = useFonts({
    PixelifySans_400Regular,
    PixelifySans_500Medium,
    PixelifySans_600SemiBold,
    PixelifySans_700Bold,
  });
  const [save, setSave] = useState<GameSave | null>(null);
  const [phase, setPhase] = useState<Phase>({ name: 'bulletin' });

  useEffect(() => {
    loadSave().then((s) => {
      const loaded = s && s.day <= LAST_DAY ? s : newSave();
      setSave({ ...loaded, launches: loaded.launches + 1 });
    });
  }, []);

  const endShift = useCallback((result: ShiftResult) => setPhase({ name: 'result', result }), []);

  // Saving happens once per finished day (GDD).
  const nextDay = async (result: ShiftResult) => {
    if (!save) return;
    let next: GameSave;
    if (result.day >= LAST_DAY) {
      next = { ...newSave(), launches: save.launches };
    } else {
      const { stats, flags } = collectEffects(result.records);
      next = {
        ...save,
        day: result.day + 1,
        stats: {
          sadakat: save.stats.sadakat + stats.sadakat,
          vicdan: save.stats.vicdan + stats.vicdan,
          para: save.stats.para + stats.para,
          yanki: save.stats.yanki + stats.yanki,
        },
        flags: [...new Set([...save.flags, ...flags])],
      };
    }
    await writeSave(next);
    setSave(next);
    setPhase({ name: 'bulletin' });
  };

  if (!fontsLoaded || !save) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {phase.name === 'bulletin' ? (
        <BulletinScreen day={save.day} onStart={() => setPhase({ name: 'shift', run: Date.now() })} />
      ) : phase.name === 'shift' ? (
        <ShiftScreen key={phase.run} day={save.day} onEnd={endShift} />
      ) : (
        <DayResultScreen
          result={phase.result}
          isLastDay={phase.result.day >= LAST_DAY}
          onNext={() => nextDay(phase.result)}
          onRetry={() => setPhase({ name: 'bulletin' })}
        />
      )}
    </SafeAreaProvider>
  );
}
