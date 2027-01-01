import { describe, expect, it } from 'vitest';
import { SOUND_KINDS, SOUND_THEMES } from './themes.js';
import { SOUND_THEME, SOUND_VOLUME, VOLUME_GAIN } from './settings.js';
import { soundOf } from './index.js';

describe('sound feedback', () => {
  it('is off until a theme is chosen', () => {
    expect(SOUND_THEME.usual).toBe('off');
    expect(SOUND_THEME.values).toEqual(['off', ...Object.keys(SOUND_THEMES)]);
  });

  it('gives every theme a sound for every kind', () => {
    for (const theme of Object.values(SOUND_THEMES)) {
      for (const kind of SOUND_KINDS) expect(theme.sounds[kind].length).toBeGreaterThan(0);
    }
  });

  it('has a gain for every volume', () => {
    for (const volume of SOUND_VOLUME.values) expect(VOLUME_GAIN[volume]).toBeGreaterThan(0);
  });

  it('sounds a notification by its tone', () => {
    expect(soundOf({ tone: 'success' })).toBe('confirm');
    expect(soundOf({ tone: 'danger' })).toBe('error');
    expect(soundOf({ tone: 'warning' })).toBe('notify');
  });
});
