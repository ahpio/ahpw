import type { ReactiveStore } from '@softov/scena/types';
import { SOUND_THEMES, type SoundKind } from './themes.js';
import { inScope, SOUND_SCOPE, SOUND_THEME, SOUND_VOLUME, VOLUME_GAIN } from './settings.js';

let context: AudioContext | undefined;

/** The page's one audio context, made on the first sound: a browser lets it start only after a gesture. */
function audio(): AudioContext | undefined {
  if (context !== undefined) return context;
  const Make = typeof AudioContext === 'undefined' ? undefined : AudioContext;
  if (Make === undefined) return undefined;
  try {
    context = new Make();
  } catch {
    return undefined;
  }
  return context;
}

/** Plays a sound of the chosen theme at the chosen volume; nothing when the theme is off or the browser cannot. */
export function play(store: ReactiveStore, kind: SoundKind): void {
  const theme = SOUND_THEMES[SOUND_THEME.read(store)];
  if (theme === undefined || !inScope(kind, SOUND_SCOPE.read(store))) return;
  const out = audio();
  if (out === undefined) return;
  if (out.state === 'suspended') void out.resume().catch(() => undefined);
  const master = VOLUME_GAIN[SOUND_VOLUME.read(store)] ?? 0.5;
  const start = out.currentTime;
  for (const one of theme.sounds[kind]) {
    const oscillator = out.createOscillator();
    const gain = out.createGain();
    oscillator.type = theme.wave;
    oscillator.frequency.value = one.hz;
    const from = start + one.at;
    const peak = Math.max(0.0001, one.gain * master * 0.3);
    // A short attack and a decay to silence, so a note ends without a click.
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.exponentialRampToValueAtTime(peak, from + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, from + one.length);
    oscillator.connect(gain).connect(out.destination);
    oscillator.start(from);
    oscillator.stop(from + one.length + 0.02);
  }
}

/** Drops the audio context, as a sign-out does. */
export function resetSound(): void {
  void context?.close().catch(() => undefined);
  context = undefined;
}
