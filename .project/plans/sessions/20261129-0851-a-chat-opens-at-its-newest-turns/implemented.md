---
title: A chat opens at its newest turns - implemented
date: 2026-11-29
refs:
  - git://e39b3ba
  - "[code://src/bridges/chat-view.ts](../../../../src/bridges/chat-view.ts)"
  - "[code://src/bridges/chat-view.test.ts](../../../../src/bridges/chat-view.test.ts)"
  - "[code://src/bridges/data.ts#L852](../../../../src/bridges/data.ts#L852)"
  - "[code://src/resources/sessions/OlderTurns.tsx](../../../../src/resources/sessions/OlderTurns.tsx)"
---

A chat now opens at its newest 20 turns, with "load older" above them in a session and in a bot chat. The handshake leaves chats out, and the summary's turn count reads `20+` while older turns are not loaded.

## What was built

- [`code://src/bridges/chat-view.ts`](../../../../src/bridges/chat-view.ts) - `windowingChats` and `windowing`: a chat subscribe names `view: { turns: 20 }`, and `initialize` and `reconnect` leave `ahp-chat:` URIs out.
- [`code://src/bridges/chat-view.test.ts`](../../../../src/bridges/chat-view.test.ts) - the unit cases and a fake host behind `MultiHostClient` that reconnects.
- [`code://src/bridges/data.ts#L852`](../../../../src/bridges/data.ts#L852) - the transport chain wraps `windowing` outside `offering`.
- [`code://src/resources/sessions/OlderTurns.tsx`](../../../../src/resources/sessions/OlderTurns.tsx) - the "load older" button, moved out of `Page.tsx`.
- [`code://src/resources/bots/chat/BotChat.tsx`](../../../../src/resources/bots/chat/BotChat.tsx) - the bot chat draws `OlderTurns` while its chat has a `turnsNextCursor`.
- [`code://src/resources/sessions/Summary.tsx`](../../../../src/resources/sessions/Summary.tsx) - the Turns figure gains `+` when `more` is set, passed by `HeaderInfo.tsx`.

## Verified

- `pnpm typecheck` and `pnpm test` pass: 195 test files, 1194 tests.
- `chat-view.test.ts` holds 8 unit cases and 3 integration cases over a reconnect. They cover a replay answer, a snapshot answer and a refused reconnect that falls back to `initialize`.
- The by-hand checks were not run: no live host was reachable from this worktree.

## Departures from the plan

- None. One fact the plan did not state: the root is in every handshake list, because `resolveConfig` defaults `initialSubscriptions` to `['ahp-root://']`, so the tests pin `['ahp-root://', 'ahp-session:/s']`.

## Left for later

- The `subscribe` rewrite can go once a library release forwards subscribe options (microsoft/agent-host-protocol#639). The handshake part stays until AHP gives the handshake a view.
