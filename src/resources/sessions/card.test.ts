import { expect, test } from 'vitest';
import type { SessionSummary } from '@microsoft/agent-host-protocol';
import { placesOf } from './Card.js';

const of = (project: string | undefined, folder: string | undefined): Pick<SessionSummary, 'project' | 'workingDirectories'> => ({
  ...(project === undefined ? {} : { project: { uri: project, displayName: 'p' } }),
  ...(folder === undefined ? {} : { workingDirectories: [folder] }),
});

test('a session in its project folder names that folder alone', () => {
  expect(placesOf(of('file:///github/ahpd', 'file:///github/ahpd'))).toEqual({ workspace: 'file:///github/ahpd' });
  // A host may or may not end a folder with a slash; the two are the same place.
  expect(placesOf(of('file:///github/ahpd/', 'file:///github/ahpd'))).toEqual({ workspace: 'file:///github/ahpd/' });
});

test('a session in a worktree names the project and the worktree', () => {
  expect(placesOf(of('file:///github/ahpd', 'file:///github/ahpd.worktrees/d5f5b1d7'))).toEqual({
    workspace: 'file:///github/ahpd',
    worktree: 'file:///github/ahpd.worktrees/d5f5b1d7',
  });
});

test('a session whose host names no project has its folder as the one place', () => {
  expect(placesOf(of(undefined, 'file:///github/ahpw'))).toEqual({ workspace: 'file:///github/ahpw' });
  expect(placesOf(of('file:///github/ahpw', undefined))).toEqual({ workspace: 'file:///github/ahpw' });
  expect(placesOf(of(undefined, undefined))).toEqual({});
});
