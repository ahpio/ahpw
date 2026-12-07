---
title: A progress frame is a notification
status: done
depends: []
layer: "bridges, shell notify"
refs:
  - "[code://src/bridges/server-info.ts](../../../../src/bridges/server-info.ts) - `readingServerInfo`, the transport wrapper this copies"
  - "[code://src/bridges/data.ts#L852](../../../../src/bridges/data.ts#L852) - the transport chain the reader joins"
  - "[code://src/shell/notify/types.ts](../../../../src/shell/notify/types.ts) - `publish`, `update`, actions that run a command"
  - "[code://src/resources/terminals/index.ts](../../../../src/resources/terminals/index.ts) - `ahp.openTerminal` with `{ host, uri }`"
---

## Objective

Every `root/progress` frame a host sends reaches `onProgress` listeners. One notification per token shows its title and latest message, offers to open the terminal it names, and ends on the last frame.

## Files

- `CREATE: src/bridges/progress.ts` - `progressFrameOf`, `readingProgress`, `onProgress` and `hearProgress`.
- `CREATE: src/bridges/progress.test.ts` - the parser, the wrapper and the listeners.
- `UPDATE: src/bridges/data.ts:852` - the transport chain reads progress for each host.
- `CREATE: src/shell/notify/progress.ts` - `progressNotice`, `registerProgress` and `settleProgress`: one notification per token.
- `CREATE: src/shell/notify/progress.test.ts` - title, message, terminal action, last frame, settle.
- `UPDATE: src/shell/notify/index.ts` - registers the progress drawer.
- `UPDATE: src/i18n/en.json` - the open terminal label.
- `UPDATE: src/i18n/es.json` - the same key.
- `UPDATE: src/i18n/pt.json` - the same key.

## Steps

1. Write `progressFrameOf` to read `{ progressToken, progress, total?, message?, _meta? }` from a `root/progress` notification.
2. Write `readingProgress` with the shape of `readingServerInfo`, and pass each frame on untouched.
3. Keep listeners in a set, which `onProgress` adds to and `hearProgress` calls, ignoring a listener's throw.
4. Join `readingProgress` to the chain in `addOne`, with the host id.
5. Write `progressNotice`: its id is the host and token, its title `x-ahpd.title` else `message`, its text `message`.
6. Add an "Open terminal" action running `ahp.openTerminal` with `{ host, uri }` when `x-ahpd.terminal` is a string; it does not dismiss.
7. Publish the first frame with `dismissAuto: false`, update each next one, and on `progress >= total` set `dismissAuto: true` with the slow time.
8. Write `settleProgress` to set the tone, and the `detail` of a failure, on a notification still on screen.
9. Register the drawer from `registerNotifications`.
10. Add `shell/notify/progress/openTerminal` to every locale.

## Validation

- `src/bridges/progress.test.ts`: the parser reads a frame and no other message.
- `src/bridges/progress.test.ts`: the wrapper passes frames on, and a listener hears the host.
- `src/shell/notify/progress.test.ts`: the title falls back to `message`, and a terminal adds the action.
- `src/shell/notify/progress.test.ts`: the last frame ends the wait, and two tokens make two notifications.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

Done 2026-12-07. The reader sits inside `readingServerInfo` in the chain. The drawer also exports `progressId` and `openTerminalAction` for task 03, and a fallback title, `shell/notify/progress/working`, for a frame with no title and no message.

