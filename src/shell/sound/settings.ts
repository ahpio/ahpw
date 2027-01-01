/**
 * Sound feedback, as the UI settings set it: which theme of short sounds
 * plays, and how loud. The default is off; nobody hears the app until they
 * choose to.
 */

import type { BindingPath } from '@softov/scena/types';
import type { SoundKind } from './themes.js';
import { chatChoice } from '../../resources/sessions/view-settings.js';

/** The themes, `off` first. Each one's sounds are in `themes.ts`. */
export const SOUND_THEME = chatChoice('$/sound/theme' as BindingPath, 'ahpw.sound.theme', ['off', 'soft', 'crisp', 'retro'], 'off');

export const SOUND_VOLUME = chatChoice('$/sound/volume' as BindingPath, 'ahpw.sound.volume', ['low', 'medium', 'high'], 'medium');

/**
 * How much of the app makes a sound: `minimal` only what the app says (its
 * notifications), `normal` adds presses and switches, `intense` adds a tick
 * on hover, on a field taking the cursor, and when a choice is picked. It chooses which sounds play, where the theme chooses what they
 * sound like.
 */
export const SOUND_SCOPE = chatChoice('$/sound/scope' as BindingPath, 'ahpw.sound.scope', ['minimal', 'normal', 'intense'], 'normal');

/** The first scope each kind plays in; it plays in every wider one too. */
export const KIND_SCOPE: Readonly<Record<SoundKind, string>> = {
  confirm: 'minimal',
  error: 'minimal',
  notify: 'minimal',
  click: 'normal',
  toggle: 'normal',
  hover: 'intense',
  focus: 'intense',
  select: 'intense',
};

/** Whether a kind plays in a scope. */
export const inScope = (kind: SoundKind, scope: string): boolean =>
  SOUND_SCOPE.values.indexOf(scope) >= SOUND_SCOPE.values.indexOf(KIND_SCOPE[kind]);

/** The gain each volume plays at. */
export const VOLUME_GAIN: Readonly<Record<string, number>> = { low: 0.25, medium: 0.5, high: 0.9 };
