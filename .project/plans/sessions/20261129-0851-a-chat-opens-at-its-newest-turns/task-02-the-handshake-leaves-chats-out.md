---
title: The handshake leaves chats out
status: done
depends: [task-01-a-chat-subscribe-names-a-view.md]
layer: "bridges"
refs:
  - "[code://src/bridges/data.ts#L613-L622](../../../../src/bridges/data.ts#L613-L622) - on `connected`, ahpw subscribes every followed channel again"
  - "[code://src/bridges/protocol-versions.test.ts#L70-L143](../../../../src/bridges/protocol-versions.test.ts#L70-L143) - a fake host behind `MultiHostClient`, the pattern for the test"
  - https://github.com/microsoft/agent-host-protocol/blob/typescript/v1.1.0/clients/typescript/src/client/hosts/runtime.ts - the runtime's handshake: `reconnect` with its URI list, `initialize` on a refusal, and how it prunes its list after a snapshot reconnect
  - file:///github/ahpd/packages/sdk/src/host/handshake.ts - ahpd drops a channel a reconnect does not name, and snapshots each named channel when the client is too far behind
  - https://github.com/microsoft/vscode/blob/1.148.0/src/vs/platform/agentHost/browser/agentHostProtocolClient.ts - VS Code filters paged chats out of `initialSubscriptions` and subscribes them one by one
---

## Objective

`initialize.initialSubscriptions` and `reconnect.subscriptions` carry no `ahp-chat:` URI, so no handshake answer holds a whole chat.
Each followed chat comes back through ahpw's own subscribe after the connect, with the view task 01 adds.

## Files

- `UPDATE: src/bridges/chat-view.ts` - `windowingChats` also filters `ahp-chat:` URIs out of the two handshake lists.
- `UPDATE: src/bridges/chat-view.test.ts` - the handshake cases, and a fake host behind `MultiHostClient` that reconnects.

## Steps

1. In `windowingChats`, filter `ahp-chat:` URIs out of `params.initialSubscriptions` on an `initialize`.
2. Filter them out of `params.subscriptions` on a `reconnect`.
3. Leave the frame as it came when the list holds no chat.
4. Write a fake host, as `bare` in `protocol-versions.test.ts`, that records each frame and answers `initialize`, `reconnect`, `subscribe`, `unsubscribe` and `listSessions`.
5. Connect a `MultiHostClient` to it through `windowing`, subscribe a session and a chat, and drop the transport.
6. Check the reconnect names the session and not the chat, with a replay answer and with a snapshot answer.
7. Check the chat's `subscribe` after the connect carries the view, and its `unsubscribe` reaches the host.
8. Make the fake host refuse the reconnect, and check the fallback `initialize` names no chat.
9. Run the page against ahpd, restart ahpd with a long chat open, and read the Log page.

## Validation

- Check these cases in `chat-view.test.ts`:
  - An `initialize` with a root, a session and a chat keeps the root and the session.
  - A `reconnect` with a session and a chat keeps the session.
  - A list with no chat goes as it came.
- The `MultiHostClient` test of steps 5 to 8 passes.
- `pnpm test` passes.
- By hand against ahpd: restart it with a long chat open.
- Check that no handshake answer holds the chat, and its `subscribe` carries the view.
- Check that a prompt sent just before the restart shows.

## Resume

Done. `windowingChats` filters `ahp-chat:` URIs out of `initialSubscriptions` on an `initialize`, and out of `subscriptions` on a `reconnect`. A list with no chat goes as it came. `chat-view.test.ts` gained the three handshake unit cases and a fake host behind `MultiHostClient`, wrapped in `windowing`. The host records frames and answers the handshake, subscribe and unsubscribe. Three integration tests cover the replay answer, the snapshot answer and a refused reconnect. Each checks the handshake names the root and the session, not the chat. The root is in every list, as `resolveConfig` defaults `initialSubscriptions` to `['ahp-root://']`; the plan did not say. The snapshot test checks the client prunes the chat from its subscriptions. The replay test checks a later chat subscribe carries the view, and its unsubscribe reaches the host. `pnpm typecheck` and `pnpm test` pass. The by-hand check against a restarted ahpd was not run: no live host is reachable from this worktree.
