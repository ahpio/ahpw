import { describe, expect, it } from 'vitest';
import { SOUND_KINDS, SOUND_THEMES } from './themes.js';
import { inScope, KIND_SCOPE, SOUND_SCOPE, SOUND_THEME, SOUND_VOLUME, VOLUME_GAIN } from './settings.js';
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

  it('widens from minimal to intense', () => {
    expect(SOUND_SCOPE.usual).toBe('normal');
    expect(inScope('notify', 'minimal')).toBe(true);
    expect(inScope('click', 'minimal')).toBe(false);
    expect(inScope('click', 'normal')).toBe(true);
    expect(inScope('hover', 'normal')).toBe(false);
    expect(inScope('hover', 'intense')).toBe(true);
    expect(inScope('focus', 'normal')).toBe(false);
    expect(inScope('select', 'normal')).toBe(false);
    expect(inScope('select', 'intense')).toBe(true);
  });

  it('gives every kind a scope', () => {
    for (const kind of SOUND_KINDS) expect(SOUND_SCOPE.values).toContain(KIND_SCOPE[kind]);
  });
});
