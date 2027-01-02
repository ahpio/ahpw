import { describe, expect, it } from 'vitest';
import type { Operation } from '../../bridges/operations.js';
import { connectorActions } from './connector-actions.js';

const op = (id: string, confirmation?: string): Operation => ({ id, label: id, ...(confirmation === undefined ? {} : { confirmation }) }) as Operation;

describe('connectorActions', () => {
  it('draws Sign in as the main button while no credential is held', () => {
    const actions = connectorActions([op('connector/signin'), op('connector/update'), op('connector/check'), op('connector/remove', 'Sure?')]);
    expect(actions.main.map((one) => one.id)).toEqual(['connector/signin']);
    expect(actions.menu.map((one) => one.id)).toEqual(['connector/update', 'connector/check']);
    expect(actions.danger.map((one) => one.id)).toEqual(['connector/remove']);
    expect(actions.signedIn).toBe(false);
  });

  it('moves Sign in and Sign out to the menu once the host offers Sign out', () => {
    const actions = connectorActions([op('connector/signin'), op('connector/logout', 'Sign out?'), op('connector/check'), op('connector/remove', 'Sure?')]);
    expect(actions.main).toEqual([]);
    expect(actions.menu.map((one) => one.id)).toEqual(['connector/signin', 'connector/check', 'connector/logout']);
    expect(actions.danger.map((one) => one.id)).toEqual(['connector/remove']);
    expect(actions.signedIn).toBe(true);
  });
});

describe('connectorActions, while the connector is off', () => {
  it('draws Enable as a main button, out of the menu', () => {
    const actions = connectorActions([op('connector/update'), op('connector/enable'), op('connector/remove', 'Sure?')]);
    expect(actions.main.map((one) => one.id)).toEqual(['connector/enable']);
    expect(actions.menu.map((one) => one.id)).toEqual(['connector/update']);
  });
});
