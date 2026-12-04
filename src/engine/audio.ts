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
  // The radio announcer's voice, one blip per letter.
  voice_1: require('../../assets/sfx/voice_1.wav'),
  voice_2: require('../../assets/sfx/voice_2.wav'),
  voice_3: require('../../assets/sfx/voice_3.wav'),
  // Background music, composed by scripts/make-music.py.
  title: require('../../assets/music/title.wav'),
  shift: require('../../assets/music/shift.wav'),
  night: require('../../assets/music/night.wav'),
  radio_march: require('../../assets/music/radio_march.wav'),
  radio_soft: require('../../assets/music/radio_soft.wav'),
} as const;

export type MusicName = 'title' | 'shift' | 'night' | 'radio_march' | 'radio_soft';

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

/** Volume of a running loop, e.g. the rain drops under the shift music. */
export function setLoopVolume(name: SoundName, volume: number) {
  if (wanted.has(name)) wanted.set(name, volume);
  const p = players[name];
  if (p) p.volume = volume;
}

// One music track at a time; switching screens swaps it.
let music: { name: MusicName; volume: number } | null = null;

function startMusic() {
  if (!music || !settings().music) return;
  try {
    const p = player(music.name);
    p.loop = true;
    p.volume = music.volume;
    if (!p.playing) {
      p.seekTo(0).catch(() => {});
      p.play();
    }
  } catch {
    // ignore, see sfx
  }
}

export function playMusic(name: MusicName | null, volume = 0.5) {
  if (music && music.name !== name) players[music.name]?.pause();
  music = name ? { name, volume } : null;
  startMusic();
}

onSettingsChange((s) => {
  for (const [name, volume] of wanted) {
    if (s.ambience) startLoop(name, volume);
    else players[name]?.pause();
  }
  if (s.music) startMusic();
  else if (music) players[music.name]?.pause();
});
