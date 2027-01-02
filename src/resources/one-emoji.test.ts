import { expect, it } from 'vitest';
import { oneEmoji } from './one-emoji.js';

it('keeps one emoji and drops anything else', () => {
  for (const one of ['✅', '👩‍💻', '🇧🇷', '1️⃣']) expect(oneEmoji(one)).toBe(one);
  for (const one of ['', 'lightbulb', '✅✅', ' ✅', '✓', 1, undefined, null]) expect(oneEmoji(one)).toBeUndefined();
});
