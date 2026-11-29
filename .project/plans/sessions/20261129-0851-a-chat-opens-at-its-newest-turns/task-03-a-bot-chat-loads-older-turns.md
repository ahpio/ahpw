---
title: A bot chat loads older turns
status: done
depends: [task-01-a-chat-subscribe-names-a-view.md]
layer: "sessions, bots"
refs:
  - "[code://src/resources/sessions/Page.tsx#L225-L241](../../../../src/resources/sessions/Page.tsx#L225-L241) - `OlderTurns`, which moves to its own module"
  - "[code://src/resources/sessions/Page.tsx#L649-L651](../../../../src/resources/sessions/Page.tsx#L649-L651) - where the session page shows it"
  - "[code://src/resources/bots/chat/BotChat.tsx#L90-L92](../../../../src/resources/bots/chat/BotChat.tsx#L90-L92) - the bot chat's turns"
  - "[code://src/resources/bots/chat/BotChat.tsx#L162](../../../../src/resources/bots/chat/BotChat.tsx#L162) - where the bot chat draws them"
---

## Objective

A bot chat with older turns not loaded shows "load older" above its first turn, the same button the session page shows.

## Files

- `CREATE: src/resources/sessions/OlderTurns.tsx` - `OlderTurns`, moved from `Page.tsx` with no change.
- `UPDATE: src/resources/sessions/Page.tsx:225-241` - the component goes; `Page.tsx` imports it.
- `UPDATE: src/resources/bots/chat/BotChat.tsx:162` - `OlderTurns` above the turns when `chat.state.turnsNextCursor` is set.

## Steps

1. Move `OlderTurns` from `Page.tsx` to `OlderTurns.tsx`, with its imports, and export it.
2. Import it in `Page.tsx`.
3. In `BotChat.tsx`, put `OlderTurns` before the turns while the chat has a `turnsNextCursor`.
4. Pass the bot chat's host and chat URI.
5. Check that a new older page does not scroll the bot chat to its end, as `following` decides.

## Validation

- `pnpm typecheck` and `pnpm test` pass.
- By hand: a bot chat of more than 20 turns shows "load older".
- A click adds older turns, and the view stays where it was.

## Resume

Done. `OlderTurns` moved from `Page.tsx` to its own `OlderTurns.tsx`, exported, and `Page.tsx` imports it. `BotChat.tsx` draws it above the turns while `chat.state.turnsNextCursor` is set, passing the bot chat's host and chat URI. A new older page does not scroll the bot chat to its end. `following` is already false once the person scrolls up to reach the button. `pnpm typecheck` and `pnpm test` pass. The by-hand check against a bot chat of more than 20 turns was not run: no live host is reachable from this worktree.
