import { describe, expect, it } from 'vitest';
import { ACTION_ICONS, EMOJIcon, iconForAction, toMonochromeEmoji } from './emojis.js';

describe('toMonochromeEmoji', () => {
  it('asks for the text form of a pictograph, and turns a colour request into a text one', () => {
    expect(toMonochromeEmoji('🤖')).toBe('🤖\u{FE0E}');
    expect(toMonochromeEmoji('⚙\u{FE0F}')).toBe('⚙\u{FE0E}');
    expect(toMonochromeEmoji('⏰\u{FE0E}')).toBe('⏰\u{FE0E}');
  });

  it('leaves letters alone', () => {
    expect(toMonochromeEmoji('AB')).toBe('AB');
  });
});

describe('EMOJIcon', () => {
  it('asks for no colour emoji', () => {
    for (const glyph of Object.values(EMOJIcon)) expect(glyph).not.toContain('\u{FE0F}');
    for (const glyph of Object.values(ACTION_ICONS)) expect(glyph).not.toContain('\u{FE0F}');
  });
});

describe('iconForAction', () => {
  it('infers monochrome icons from standard action names and namespaced operation ids', () => {
    expect(iconForAction('remove')).toBe(EMOJIcon.trash);
    expect(iconForAction('conversation/close')).toBe(EMOJIcon.close);
    expect(iconForAction('revoke')).toBe(EMOJIcon.clear);
    expect(iconForAction('update', 'Editar')).toBe(EMOJIcon.edit);
    expect(iconForAction('conversation/take-over')).toBe(EMOJIcon.forward);
    expect(iconForAction('conversation/release')).toBe(EMOJIcon.back);
    expect(iconForAction('conversation/assign')).toBe(EMOJIcon.users);
    expect(iconForAction('conversation/send-template')).toBe(EMOJIcon.commentSend);
    expect(iconForAction('contact/toggle-opt-out')).toBe(EMOJIcon.clear);
    expect(iconForAction('contact/set-tags')).toBe(EMOJIcon.tag);
  });

  it('respects explicit icon keys or glyphs and falls back to label when id is opaque', () => {
    expect(iconForAction('custom', 'Custom', 'pin')).toBe(EMOJIcon.pin);
    expect(iconForAction('custom', 'Custom', '🔥')).toBe('🔥\u{FE0E}');
    expect(iconForAction('op-42', 'Remove item')).toBe(EMOJIcon.trash);
    expect(iconForAction('op-42', 'Mystery')).toBeUndefined();
  });
});
