import { describe, expect, it } from 'vitest';
import { botSlugOf, headedTurns, namesInConfig, participantLook, participantOf, type ParticipantBook } from './participant-look.js';

const book = (over: Partial<ParticipantBook> = {}): ParticipantBook => ({ named: new Map(), bots: new Map(), ...over });

describe('participantOf', () => {
  it('reads the participant a conversation\'s message names', () => {
    expect(participantOf({ _meta: { 'ahpd.participant': 'bot:exo' } })).toBe('bot:exo');
    expect(participantOf({ _meta: { 'ahpd.participant': ' user:ana ' } })).toBe('user:ana');
  });

  it('reads none from a message that names no participant', () => {
    expect(participantOf({})).toBeUndefined();
    expect(participantOf({ _meta: { 'ahpd.participant': '' } })).toBeUndefined();
    expect(participantOf({ _meta: { 'ahpd.participant': 3 } })).toBeUndefined();
  });
});

describe('namesInConfig', () => {
  it('keeps the name each entry gives, the first entry of an id winning', () => {
    const names = namesInConfig([{ id: 'bot:exo', name: 'Exo the Second' }, 'user:ana', { id: 'flow:welcome' }, { id: 'bot:exo', name: 'Other' }]);
    expect([...names]).toEqual([['bot:exo', 'Exo the Second']]);
  });

  it('is empty for a config that holds no list', () => {
    expect(namesInConfig(undefined).size).toBe(0);
    expect(namesInConfig({ id: 'bot:exo' }).size).toBe(0);
  });
});

describe('participantLook', () => {
  const ember = { name: 'Ember', color: 'orange', body: 'round' };

  it('names a bot by the bots this page knows, with its look', () => {
    expect(participantLook('bot:ember', book({ bots: new Map([['ember', ember]]) }))).toEqual({ id: 'bot:ember', name: 'Ember', kind: 'bot', bot: ember, mine: false });
  });

  it('takes the session\'s name for a participant over a bot\'s own', () => {
    const look = participantLook('bot:ember', book({ named: new Map([['bot:ember', 'Host of the show']]), bots: new Map([['ember', ember]]) }));
    expect(look.name).toBe('Host of the show');
    expect(look.bot).toBe(ember);
  });

  it('names a person by their id, and knows the reader', () => {
    expect(participantLook('user:ana', book({ me: 'user:ana' }))).toEqual({ id: 'user:ana', name: 'ana', kind: 'user', mine: true });
    expect(participantLook('user:bo', book({ me: 'user:ana' })).mine).toBe(false);
  });

  it('calls a participant it does not know by the id the host sent', () => {
    expect(participantLook('flow:welcome', book())).toMatchObject({ name: 'flow:welcome', kind: 'other' });
    expect(participantLook('bot:ghost', book())).toMatchObject({ name: 'bot:ghost', kind: 'bot' });
    expect(participantLook('bot:ghost', book()).bot).toBeUndefined();
  });

  it('reads a bot\'s slug, and none from another kind', () => {
    expect(botSlugOf('bot:exo')).toBe('exo');
    expect(botSlugOf('bot:')).toBeUndefined();
    expect(botSlugOf('user:exo')).toBeUndefined();
  });
});

describe('headedTurns', () => {
  it('heads each run of one participant once, so two talking take turns with a header each', () => {
    expect(headedTurns(['bot:ember', 'bot:ember', 'bot:exo', 'bot:ember'], undefined)).toEqual([true, false, true, true]);
  });

  it('heads none of the reader\'s own posts, and a post after them again', () => {
    expect(headedTurns(['bot:exo', 'user:ana', 'bot:exo', 'bot:exo'], 'user:ana')).toEqual([true, false, true, false]);
  });

  it('heads no turn that names no participant, which ends a run', () => {
    expect(headedTurns([undefined, 'bot:exo', undefined, 'bot:exo'], undefined)).toEqual([false, true, false, true]);
  });
});
