/** One emoji: a single glyph with its joiners, skin tones and variation selectors; a flag; a keycap. */
const ONE = /^(?:\p{Regional_Indicator}{2}|[0-9#*]️?⃣|\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?)*)$/u;

/** The value when it is exactly one emoji, else nothing: a host's `emoji` that is not one is left out, and `icon` is used. */
export const oneEmoji = (value: unknown): string | undefined => (typeof value === 'string' && ONE.test(value) ? value : undefined);
