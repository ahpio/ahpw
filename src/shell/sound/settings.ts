/**
 * Sound feedback, as the UI settings set it: which theme of short sounds
 * plays, and how loud. The default is off; nobody hears the app until they
 * choose to.
 */

import type { BindingPath } from '@softov/scena/types';
import { chatChoice } from '../../resources/sessions/view-settings.js';

/** The themes, `off` first. Each one's sounds are in `themes.ts`. */
export const SOUND_THEME = chatChoice('$/sound/theme' as BindingPath, 'ahpw.sound.theme', ['off', 'soft', 'crisp', 'retro'], 'off');

export const SOUND_VOLUME = chatChoice('$/sound/volume' as BindingPath, 'ahpw.sound.volume', ['low', 'medium', 'high'], 'medium');

/** The gain each volume plays at. */
export const VOLUME_GAIN: Readonly<Record<string, number>> = { low: 0.25, medium: 0.5, high: 0.9 };
