/**
 * The sounds of each theme, as notes to synthesize: no audio files, so a
 * theme costs bytes and plays the same everywhere.
 */

/** What a sound marks. */
export type SoundKind = 'hover' | 'focus' | 'select' | 'click' | 'toggle' | 'confirm' | 'error' | 'notify';

export const SOUND_KINDS: readonly SoundKind[] = ['hover', 'focus', 'select', 'click', 'toggle', 'confirm', 'error', 'notify'];

/** One tone: its pitch in Hz, when it starts and how long it lasts in seconds, and its peak gain. */
export interface Note {
  hz: number;
  at: number;
  length: number;
  gain: number;
}

export interface SoundTheme {
  wave: OscillatorType;
  sounds: Readonly<Record<SoundKind, readonly Note[]>>;
}

const note = (hz: number, at: number, length: number, gain = 0.6): Note => ({ hz, at, length, gain });

export const SOUND_THEMES: Readonly<Record<string, SoundTheme>> = {
  // Round and quiet: sine tones.
  soft: {
    wave: 'sine',
    sounds: {
      hover: [note(1320, 0, 0.025, 0.12)],
      focus: [note(740, 0, 0.04, 0.18)],
      select: [note(587, 0, 0.05, 0.3), note(880, 0.045, 0.07, 0.3)],
      click: [note(660, 0, 0.05, 0.35)],
      toggle: [note(520, 0, 0.06, 0.4), note(780, 0.05, 0.08, 0.4)],
      confirm: [note(523, 0, 0.09), note(784, 0.08, 0.16)],
      error: [note(330, 0, 0.12), note(247, 0.11, 0.2)],
      notify: [note(880, 0, 0.1, 0.5), note(1175, 0.1, 0.18, 0.4)],
    },
  },
  // Bright and short: triangle tones.
  crisp: {
    wave: 'triangle',
    sounds: {
      hover: [note(2400, 0, 0.012, 0.1)],
      focus: [note(1100, 0, 0.02, 0.2)],
      select: [note(1200, 0, 0.025, 0.35), note(1800, 0.025, 0.035, 0.35)],
      click: [note(1400, 0, 0.025, 0.4)],
      toggle: [note(1000, 0, 0.03, 0.45), note(1500, 0.03, 0.04, 0.45)],
      confirm: [note(988, 0, 0.05), note(1319, 0.05, 0.09)],
      error: [note(300, 0, 0.07), note(220, 0.07, 0.12)],
      notify: [note(1568, 0, 0.05), note(1568, 0.09, 0.08)],
    },
  },
  // Chiptune: square tones, kept low in gain.
  retro: {
    wave: 'square',
    sounds: {
      hover: [note(1760, 0, 0.015, 0.07)],
      focus: [note(587, 0, 0.025, 0.12)],
      select: [note(659, 0, 0.03, 0.18), note(988, 0.03, 0.04, 0.18)],
      click: [note(880, 0, 0.03, 0.2)],
      toggle: [note(440, 0, 0.04, 0.22), note(660, 0.04, 0.05, 0.22)],
      confirm: [note(523, 0, 0.06, 0.25), note(659, 0.06, 0.06, 0.25), note(784, 0.12, 0.1, 0.25)],
      error: [note(196, 0, 0.1, 0.25), note(147, 0.1, 0.18, 0.25)],
      notify: [note(784, 0, 0.06, 0.22), note(988, 0.07, 0.06, 0.22), note(784, 0.14, 0.09, 0.22)],
    },
  },
};
