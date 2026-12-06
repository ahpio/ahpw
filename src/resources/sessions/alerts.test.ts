// @vitest-environment jsdom
import { expect, test } from 'vitest';
import type { SessionSummary } from '@microsoft/agent-host-protocol';
import { alertId, eventOf, noticeOf } from './alerts.js';

test('a session that starts waiting needs you, from any activity', () => {
  expect(eventOf('running', 'input')).toBe('needs-you');
  expect(eventOf('idle', 'input')).toBe('needs-you');
});

test('a turn that ends finishes or fails', () => {
  expect(eventOf('running', 'idle')).toBe('finished');
  expect(eventOf('input', 'idle')).toBe('finished');
  expect(eventOf('running', 'error')).toBe('failed');
});

test('a first sight, no change, a start and an idle session erroring say nothing', () => {
  expect(eventOf(undefined, 'input')).toBeNull();
  expect(eventOf('running', 'running')).toBeNull();
  expect(eventOf('idle', 'running')).toBeNull();
  expect(eventOf('input', 'running')).toBeNull();
  expect(eventOf('idle', 'error')).toBeNull();
});

test('the notice names the session, opens it on its host, and carries a browser alert', () => {
  const session = { resource: 'ahp-session://a', title: 'Fix the build' } as SessionSummary;
  const notice = noticeOf('alpha', session, 'needs-you');
  expect(notice).toMatchObject({ id: alertId('alpha', 'ahp-session://a'), type: 'attention', title: 'Fix the build needs you', dismissAuto: false, alert: { title: 'Fix the build', body: 'Needs you' } });
  expect(notice.actions?.[0]).toMatchObject({ command: 'ahp.openSession', args: { host: 'alpha', resource: 'ahp-session://a' } });
  expect(noticeOf('alpha', { ...session, title: '' }, 'finished')).toMatchObject({ type: 'action.finished', tone: 'success', title: 'Untitled finished' });
});

test('a session on screen is watched, as a group tab of main, and not when the page is behind', async () => {
  const { createScena } = await import('@softov/scena/core');
  const { watched } = await import('./alerts.js');
  const scena = createScena();
  scena.surfaces.open({ surface: 'main', key: 'session:alpha:ahp-session://a', resource: { component: 'SessionPage' } });
  scena.surfaces.open({ surface: 'main', key: 'session:alpha:ahp-session://b', resource: { component: 'SessionPage' } });
  scena.layout.setSurface('main', { visible: true, layout: 'tab-panel', tabPanel: { tree: { kind: 'split', direction: 'row', ratio: 0.5, first: { kind: 'leaf', id: 'g1', tabs: ['session:alpha:ahp-session://a'], activeKey: 'session:alpha:ahp-session://a' }, second: { kind: 'leaf', id: 'g2', tabs: ['session:alpha:ahp-session://b'], activeKey: 'session:alpha:ahp-session://b' } } } });
  const focus = document.hasFocus;
  document.hasFocus = () => true;
  expect(watched(scena, 'alpha', 'ahp-session://a')).toBe(true);
  expect(watched(scena, 'alpha', 'ahp-session://c')).toBe(false);
  document.hasFocus = () => false;
  expect(watched(scena, 'alpha', 'ahp-session://a')).toBe(false);
  document.hasFocus = focus;
});
