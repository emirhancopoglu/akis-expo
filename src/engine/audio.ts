import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { onSettingsChange, settings } from '../settings';

// Sounds are synthesised by scripts/make-sounds.py.
const sources = {
  notify: require('../../assets/sfx/notify.wav'),
  jingle: require('../../assets/sfx/jingle.wav'),
  pulse: require('../../assets/sfx/pulse.wav'),
  rain: require('../../assets/sfx/rain.wav'),
  approve: require('../../assets/sfx/approve.wav'),
  delete: require('../../assets/sfx/delete.wav'),
  tag: require('../../assets/sfx/tag.wav'),
  wrong: require('../../assets/sfx/wrong.wav'),
  tap: require('../../assets/sfx/tap.wav'),
  cough: require('../../assets/sfx/cough.wav'),
} as const;

export type SoundName = keyof typeof sources;

const players: Partial<Record<SoundName, AudioPlayer>> = {};

function player(name: SoundName): AudioPlayer {
  let p = players[name];
  if (!p) {
    p = createAudioPlayer(sources[name]);
    players[name] = p;
  }
  return p;
}

export async function initAudio() {
  try {
    // Respect the iPhone's silent switch, and do not stop the player's own music.
    await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
  } catch {
    // Audio mode is best effort; the game works without sound.
  }
}

export function sfx(name: SoundName, volume = 1) {
  if (!settings().sound) return;
  try {
    const p = player(name);
    p.volume = volume;
    p.seekTo(0).catch(() => {});
    p.play();
  } catch {
    // Browsers may block audio until the first tap.
  }
}

/** Loops the player asked for, so they can resume when ambience is switched back on. */
const wanted = new Map<SoundName, number>();

export function startLoop(name: SoundName, volume: number) {
  wanted.set(name, volume);
  if (!settings().ambience) return;
  try {
    const p = player(name);
    p.loop = true;
    p.volume = volume;
    if (!p.playing) p.play();
  } catch {
    // ignore, see sfx
  }
}

export function stopLoop(name: SoundName) {
  wanted.delete(name);
  players[name]?.pause();
}

onSettingsChange((s) => {
  for (const [name, volume] of wanted) {
    if (s.ambience) startLoop(name, volume);
    else players[name]?.pause();
  }
});
