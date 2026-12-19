import { translate } from '@softov/scena';
import { terminalReducer, type TerminalAction, type TerminalClaim, type TerminalContentPart, type TerminalInfo, type TerminalState } from '@microsoft/agent-host-protocol';

function bag(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** One part's text: a `command` part's `output`, any other part's `value`. */
function partText(part: TerminalContentPart): string {
  if (part.type === 'command') return typeof part.output === 'string' ? part.output : '';
  return typeof part.value === 'string' ? part.value : '';
}

/** The raw stream the parts hold, as the protocol joins them. */
export function joinParts(content: readonly TerminalContentPart[]): string {
  let out = '';
  for (const part of content) out += partText(part);
  return out;
}

/**
 * A snapshot with the fields `terminalReducer` reads filled in: `content`,
 * `lifecycle` and `claim`. Everything else stays as the host sent it.
 */
export function normalizeState(raw: unknown): TerminalState {
  const held = bag(raw);
  const lifecycle = bag(held.lifecycle);
  const exitCode = num(lifecycle.exitCode);
  return {
    ...(held as object),
    title: str(held.title) ?? '',
    content: Array.isArray(held.content) ? (held.content as TerminalContentPart[]) : [],
    // `TerminalLifecycleStatus` is a `const enum`, so the wire strings are spelled.
    lifecycle: (str(lifecycle.status) === 'exited'
      ? { status: 'exited', ...(exitCode === null ? {} : { exitCode }) }
      : { status: 'running' }) as TerminalState['lifecycle'],
    claim: isClaim(held.claim) ? held.claim : clientClaim(''),
  } as TerminalState;
}

/**
 * How much of a terminal's stream a client keeps, as ahpd keeps for a client
 * that subscribes late: past it, the front goes. Without it, a terminal that
 * writes all day grows without end here, and each frame joins and compares
 * all of it: a few megabytes of output took a frame's whole time.
 */
export const KEEP = 200_000;

/** A terminal's state as this client folds it: with how much of its stream's front it dropped, which the host never sends. */
export type FoldedTerminal = TerminalState & { trimmed?: number };

/** The characters a part holds. */
const sizeOf = (part: TerminalContentPart): number => partText(part).length;

/**
 * The content cut to its last `KEEP` characters once it holds twice that, so
 * a cut comes once per `KEEP` characters written, not on each one: whole parts
 * from the front, then the first part's front. `trimmed` counts what went.
 */
export function trimmed(state: FoldedTerminal): FoldedTerminal {
  let size = 0;
  for (const part of state.content) size += sizeOf(part);
  if (size <= 2 * KEEP) return state;
  const parts = [...state.content];
  let gone = 0;
  while (size - gone > KEEP && parts.length > 1 && size - gone - sizeOf(parts[0]!) >= KEEP) gone += sizeOf(parts.shift()!);
  const head = parts[0];
  const excess = size - gone - KEEP;
  if (head !== undefined && excess > 0) {
    parts[0] = head.type === 'command' ? { ...head, output: head.output.slice(excess) } : { ...head, value: head.value.slice(excess) };
    gone += excess;
  }
  return { ...state, content: parts, trimmed: (state.trimmed ?? 0) + gone };
}

/** Fold one action into a terminal's state; the reducer `follow` takes. Its content is kept to its last `KEEP` characters or so. */
export function foldTerminal(state: unknown, action: unknown): FoldedTerminal {
  // The reducer spreads the state, so `trimmed` goes along.
  return trimmed(terminalReducer(normalizeState(state), action as TerminalAction) as FoldedTerminal);
}

export function isClaim(value: unknown): value is TerminalClaim {
  const kind = str(bag(value).kind);
  return kind === 'client' || kind === 'session';
}

/** The claim this client makes on a terminal it creates. */
export function clientClaim(clientId: string): TerminalClaim {
  return { kind: 'client', clientId } as TerminalClaim;
}

/** Who holds a terminal's keyboard: this client, a session's tool call, or another client. */
export type Holder = { kind: 'you' } | { kind: 'session'; session: string } | { kind: 'another' };

export function holderOf(claim: unknown, clientId: string | null): Holder {
  const held = bag(claim);
  if (held.kind === 'session') return { kind: 'session', session: str(held.session) ?? '' };
  if (held.kind === 'client' && clientId !== null && held.clientId === clientId) return { kind: 'you' };
  return { kind: 'another' };
}

export function hasExited(info: Pick<TerminalInfo, 'lifecycle'>): boolean {
  return bag(info.lifecycle).status === 'exited';
}

/** The exit code a finished terminal named, or null. */
export function exitCodeOf(info: Pick<TerminalInfo, 'lifecycle'>): number | null {
  return num(bag(info.lifecycle).exitCode);
}

let counter = 0;

/** A new terminal URI, chosen by this client. */
export function newTerminalUri(): string {
  counter += 1;
  return `ahp-terminal:/${Date.now().toString(36)}-${counter.toString(36)}`;
}

/** How far the screen has drawn a terminal's stream: where it ended, counted from the stream's start, and the characters before that end. */
export interface Drawn {
  end: number;
  anchor: string;
}

/** The characters a drawn end keeps, to tell the same stream from a new one. */
const ANCHOR = 64;

/**
 * What to write to the screen to go from `drawn` to `next`, which starts
 * `trimmed` characters into the stream: the new tail, when `next` still holds
 * the drawn end and the characters before it; else all of `next` after a reset
 * (cleared, or a snapshot of another stretch). A front this client trimmed is
 * not a reset, so the screen keeps its scrollback.
 */
export function deltaOf(drawn: Drawn, next: string, trimmed = 0): { reset: boolean; text: string; drawn: Drawn } {
  const at = drawn.end - trimmed;
  // The part of the drawn end's characters a trim left, which must still be there.
  const kept = Math.min(drawn.anchor.length, Math.max(at, 0));
  const reset = at < 0 || at > next.length || next.slice(at - kept, at) !== drawn.anchor.slice(drawn.anchor.length - kept);
  const text = reset ? next : next.slice(at);
  const end = trimmed + next.length;
  return { reset, text, drawn: { end, anchor: next.slice(Math.max(0, next.length - ANCHOR)) } };
}

/** Nothing drawn yet. */
export const NOTHING_DRAWN: Drawn = { end: 0, anchor: '' };

/** A terminal's name as a tab or a row shows it. */
export function terminalTitle(info: { title?: string; resource?: string }): string {
  return info.title !== undefined && info.title !== '' ? info.title : translate('terminals/terminal');
}

/** Whether a terminal's directory is `folder` or under it; both are URIs. */
export function inFolder(cwd: string | undefined, folder: string): boolean {
  if (cwd === undefined) return false;
  const root = folder.replace(/\/+$/, '');
  return cwd.replace(/\/+$/, '') === root || cwd.startsWith(`${root}/`);
}
