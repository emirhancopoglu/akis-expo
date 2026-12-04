import {
  PixelifySans_400Regular,
  PixelifySans_500Medium,
  PixelifySans_600SemiBold,
  PixelifySans_700Bold,
  useFonts,
} from '@expo-google-fonts/pixelify-sans';
import { Jersey15_400Regular } from '@expo-google-fonts/jersey-15';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import FadeIn from './src/components/FadeIn';

import { economy, LAST_DAY } from './src/data';
import { initAudio, MusicName, playMusic, setLoopVolume, startLoop } from './src/engine/audio';
import { DayClose, isEvicted, nightFor } from './src/engine/economy';
import { radioFor } from './src/engine/radio';
import { ShiftResult } from './src/engine/shift';
import { clearSave, GameSave, loadSave, newSave, writeSave } from './src/save';
import BulletinScreen from './src/screens/BulletinScreen';
import DayEndScreen from './src/screens/DayEndScreen';
import GameOverScreen, { GameOverReason } from './src/screens/GameOverScreen';
import NightScreen, { NightOutcome } from './src/screens/NightScreen';
import EndingScreen from './src/screens/EndingScreen';
import IntroScreen from './src/screens/IntroScreen';
import RadioScreen from './src/screens/RadioScreen';
import ShiftScreen from './src/screens/ShiftScreen';
import TitleScreen from './src/screens/TitleScreen';
import { loadSettings } from './src/settings';
import { colors } from './src/theme';

// GDD day loop: morning bulletin, shift, day end, night. Saved once per finished day.
type Phase =
  | { name: 'title' }
  | { name: 'intro' }
  | { name: 'radio' }
  | { name: 'bulletin' }
  | { name: 'shift'; run: number }
  | { name: 'dayEnd'; result: ShiftResult }
  | { name: 'night'; close: DayClose }
  | { name: 'over'; reason: GameOverReason }
  | { name: 'ending' };

const freshSave = () => newSave(economy.start_savings);

/** Every morning opens with the kitchen radio, when the day has a broadcast, then the bulletin. */
const morning = (s: GameSave): Phase => (radioFor(s.day, s.flags) ? { name: 'radio' } : { name: 'bulletin' });

// Keep the native splash up until fonts, settings and the save are ready.
SplashScreen.preventAutoHideAsync().catch(() => {});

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
    Jersey15_400Regular,
  });
  const [save, setSave] = useState<GameSave | null>(null);
  /** False until a game has been saved at least once; hides "Devam et". */
  const [hasSave, setHasSave] = useState(false);
  const [phase, setPhase] = useState<Phase>({ name: 'title' });

  // GDD: it always rains.
  useEffect(() => {
    loadSettings()
      .then(initAudio)
      .then(() => startLoop('rain', 0.35));
  }, []);

  useEffect(() => {
    loadSave().then((saved) => {
      const s = saved && saved.day <= LAST_DAY ? saved : freshSave();
      setHasSave(s === saved);
      setSave({ ...s, launches: s.launches + 1 });
    });
  }, []);

  // Music and rain follow the screen: radio march with the bulletin, a soft loop under the feed,
  // a lullaby at night (or the radio, when the night's narration mentions it).
  const nightRadio =
    phase.name === 'night' ? nightFor(save?.day ?? 0, phase.close.flags, phase.close.stats).find((m) => m.music)?.music : undefined;
  useEffect(() => {
    const mix: Record<Phase['name'], [MusicName | null, number, number] | undefined> = {
      title: ['title', 0.45, 0.3],
      intro: undefined, // IntroScreen picks its own (the radio, then the theme)
      radio: ['radio_march', 0.16, 0.2],
      bulletin: ['radio_march', 0.4, 0.2],
      shift: ['shift', 0.35, 0.15],
      dayEnd: [null, 0, 0.35],
      night: [nightRadio ?? 'night', 0.4, 0.3],
      over: [null, 0, 0.35],
      ending: ['title', 0.5, 0.25],
    };
    const m = mix[phase.name];
    if (!m) return;
    playMusic(m[0], m[1]);
    setLoopVolume('rain', m[2]);
  }, [phase.name, nightRadio]);

  const ready = fontsLoaded && save !== null;
  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  const newGame = async () => {
    await clearSave();
    setSave({ ...freshSave(), launches: save?.launches ?? 1 });
    setHasSave(false);
    setPhase({ name: 'intro' });
  };

  // Quitting mid-shift drops the day's progress and reopens the last save.
  const quitToTitle = async () => {
    const saved = await loadSave();
    if (saved && save) setSave({ ...saved, launches: save.launches });
    setPhase({ name: 'title' });
  };

  const endShift = useCallback((result: ShiftResult) => {
    setPhase(result.endReason === 'fired' ? { name: 'over', reason: 'fired' } : { name: 'dayEnd', result });
  }, []);

  const toNight = (close: DayClose) => {
    setPhase(isEvicted(close.family) ? { name: 'over', reason: 'evicted' } : { name: 'night', close });
  };

  const sleep = async (close: DayClose, night: NightOutcome) => {
    if (!save) return;
    const savings = close.savings - night.spent;
    const next: GameSave = {
      ...save,
      day: save.day + 1,
      savings,
      family: close.family,
      stats: {
        sadakat: close.stats.sadakat + night.stats.sadakat,
        vicdan: close.stats.vicdan + night.stats.vicdan,
        para: savings,
        yanki: close.stats.yanki + night.stats.yanki,
      },
      flags: [...new Set([...close.flags, ...night.flags])],
      lastWarnings: close.warnings,
      ozgeAgree: save.ozgeAgree + close.ozgeAgree,
      ozgeTotal: save.ozgeTotal + close.ozgeTotal,
      objections: save.objections + close.objections,
      mercy: save.mercy + close.mercy,
    };
    await writeSave(next);
    setSave(next);
    setHasSave(true);
    setPhase(next.day > LAST_DAY ? { name: 'ending' } : morning(next));
  };

  const restart = async (reason: GameOverReason | 'ending') => {
    if (!save) return;
    // Fired or evicted: reopen the last saved day. After an ending: back to the title, save wiped.
    if (reason === 'demo_end' || reason === 'ending') {
      await clearSave();
      setSave({ ...freshSave(), launches: save.launches });
      setHasSave(false);
      setPhase({ name: 'title' });
      return;
    }
    const s = await loadOrStart();
    setSave(s);
    setPhase(morning(s));
  };

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: colors.night }} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <FadeIn key={phase.name === 'shift' ? `shift${phase.run}` : phase.name}>
        {phase.name === 'title' ? (
          <TitleScreen
            savedDay={hasSave ? save.day : null}
            onContinue={() => setPhase(morning(save))}
            onNewGame={newGame}
          />
        ) : phase.name === 'intro' ? (
          <IntroScreen onDone={() => setPhase(morning(save))} />
        ) : phase.name === 'radio' && radioFor(save.day, save.flags) ? (
          <RadioScreen
            day={save.day}
            broadcast={radioFor(save.day, save.flags)!}
            onDone={() => setPhase({ name: 'bulletin' })}
          />
        ) : phase.name === 'bulletin' || phase.name === 'radio' ? (
          <BulletinScreen
            day={save.day}
            lastWarnings={save.lastWarnings}
            flags={save.flags}
            ozgeUyum={save.ozgeTotal ? Math.round((save.ozgeAgree / save.ozgeTotal) * 100) : null}
            onStart={() => setPhase({ name: 'shift', run: Date.now() })}
          />
        ) : phase.name === 'shift' ? (
          <ShiftScreen
            key={phase.run}
            day={save.day}
            flags={save.flags}
            ozgeAgree={save.ozgeAgree}
            ozgeTotal={save.ozgeTotal}
            onEnd={endShift}
            onQuit={quitToTitle}
          />
        ) : phase.name === 'dayEnd' ? (
          <DayEndScreen save={save} result={phase.result} onContinue={toNight} />
        ) : phase.name === 'night' ? (
          <NightScreen
            day={save.day}
            flags={phase.close.flags}
            stats={phase.close.stats}
            savings={phase.close.savings}
            motherHealth={phase.close.family.motherHealth}
            onSleep={(n) => sleep(phase.close, n)}
          />
        ) : phase.name === 'ending' ? (
          <EndingScreen save={save} onRestart={() => restart('ending')} />
        ) : (
          <GameOverScreen
            reason={phase.reason}
            day={phase.reason === 'demo_end' ? LAST_DAY : save.day}
            onRestart={() => restart(phase.reason)}
          />
        )}
      </FadeIn>
    </SafeAreaProvider>
  );
}
