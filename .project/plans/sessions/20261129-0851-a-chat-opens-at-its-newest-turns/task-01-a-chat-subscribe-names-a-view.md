---
title: A chat subscribe names a view
status: done
depends: []
layer: "bridges"
refs:
  - "[code://src/bridges/protocol-versions.ts#L43-L81](../../../../src/bridges/protocol-versions.ts#L43-L81) - the rewrite to copy: a pure function over a frame, string or object, and a transport wrapper"
  - "[code://src/bridges/data.ts#L851](../../../../src/bridges/data.ts#L851) - the transport chain the wrapper joins"
  - "[code://src/bridges/data.ts#L235-L241](../../../../src/bridges/data.ts#L235-L241) - `subscribeShared`, which stays as it is"
  - npm://@microsoft/agent-host-protocol@1.1.0 - `AhpClient.subscribe` sends `{ method: 'subscribe', params: { channel, delivery?, view? } }`
---

## Objective

Every `subscribe` request for an `ahp-chat:` channel leaves the page with `view: { turns: 20 }`.
A `subscribe` that already names a view, and every other frame, goes as it came.

## Files

- `CREATE: src/bridges/chat-view.ts` - `CHAT_VIEW_TURNS`, `windowingChats(message)`, and `windowing(inner)`, with a module comment on why the rewrite exists and when it goes.
- `CREATE: src/bridges/chat-view.test.ts` - the cases of `windowingChats`.
- `UPDATE: src/bridges/data.ts:851` - the chain becomes `windowing(offering(observing(...)))`, so the Log page shows the frame as sent.
- `UPDATE: CHANGELOG.md` - a line under *Unreleased*, *Changed*.

## Steps

1. Export `CHAT_VIEW_TURNS = 20` from `chat-view.ts`.
2. Write `windowingChats(message)`, which reads a string or an object frame as `offeringEveryVersion` does.
3. Return the frame as it came unless `method` is `subscribe` and `params.channel` starts with `ahp-chat:`.
4. Return it as it came when `params.view` is already set.
5. Add `view: { turns: CHAT_VIEW_TURNS }` to `params`, and keep the frame's type, string or object.
6. Write `windowing(inner)`, an `AhpTransport` whose `send` passes each frame through `windowingChats`.
7. Wrap the transport in `data.ts:851` with `windowing`, outside `offering`.
8. Write the module comment: `MultiHostClient` drops a view (issue 638), and PR 639 forwards it.
9. Write the cases in `chat-view.test.ts`.
10. Add the changelog line: a long chat opens at its newest 20 turns, with "load older" above them.

## Validation

- Check these cases in `chat-view.test.ts`:
  - A `subscribe` of `ahp-chat:/x` gains `view: { turns: 20 }`, as an object and as a string.
  - A `subscribe` of `ahp-session:/x`, `ahp-root://` or a terminal goes as it came.
  - A `subscribe` of a chat with its own view keeps that view.
  - A `subscribe` with `delivery` keeps it beside the new view.
  - A frame that is not JSON, and a response, go as they came.
- `pnpm typecheck` and `pnpm test` pass.
- By hand against ahpd: open a chat of more than 20 turns.
- Check the Log page shows the `subscribe` with its view, and the page shows "load older".

## Resume

Done. `chat-view.ts` holds `CHAT_VIEW_TURNS`, `windowingChats` and `windowing`. `windowingChats` adds `view: { turns: 20 }` to a `subscribe` of an `ahp-chat:` channel that has no view. It keeps a view the frame already has, and passes every other frame as it came, as a string or an object. `data.ts` wraps the transport as `windowing(offering(observing(...)))`, so the Log page shows the frame as sent. `chat-view.test.ts` covers the view, the untouched channels, the kept view, the delivery and the non-JSON or response frames. The changelog gained a line. `pnpm typecheck` and `pnpm test` pass. The by-hand check against ahpd was not run: no live host is reachable from this worktree.
