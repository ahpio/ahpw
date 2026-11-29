---
title: A chat opens at its newest turns
domain: sessions
status: built
priority: high
created: 2026-11-29
revalidated: 2026-11-29
requires: []
changes: []
creates: []
decisions: []
refs:
  - https://github.com/ahpio/ahpw/issues/156 - the issue: a view-less subscribe of a 103-turn chat is 39.7 MB; with `view: { turns: 20 }` it is 6.5 MB
  - https://github.com/microsoft/agent-host-protocol/issues/638 - upstream: `HostRuntime` and `MultiHostClient` drop a subscribe view
  - https://github.com/microsoft/agent-host-protocol/pull/639 - upstream fix, open on 2026-11-29; it forwards `subscribe` options and leaves the handshake as it is
  - https://github.com/microsoft/vscode/blob/1.148.0/src/vs/platform/agentHost/browser/agentHostProtocolClient.ts - VS Code sends `view: { turns: 10 }` on chat subscribes, and leaves paged chats out of `initialSubscriptions`
  - https://github.com/microsoft/vscode/blob/1.148.0/src/vs/platform/agentHost/AGENTS.md - "Paged chat history is a subscription view, not provider state"
  - https://github.com/microsoft/vscode/blob/1.148.0/src/vs/platform/agentHost/node/chatHistoryView.ts - the 1.148 host answers `view.turns` with a tail of at most 4 MiB and a cursor per subscription
  - https://github.com/microsoft/vscode/blob/1.148.0/src/vs/platform/agentHost/node/protocolServerHandler.ts - the 1.148 host answers `fetchTurns` with `chat/turnsLoaded` to the asking client; 1.141 ignores `view`
  - npm://@microsoft/agent-host-protocol@1.1.0 - `SubscribeView.turns`; `AhpClient.subscribe` writes `params: { channel, view }`; `initialSubscriptions` and `reconnect.subscriptions` are plain URI lists
  - file:///github/ahpd/packages/sdk/src/sessions/paging.ts - ahpd answers `view.turns` with the newest turns and `turnsNextCursor`, and pages 50 turns
  - file:///github/ahpd/packages/sdk/src/host/handshake.ts - ahpd answers a reconnect with a replay, or with whole snapshots when the client is too far behind
  - "[code://src/bridges/protocol-versions.ts#L43-L81](../../../../src/bridges/protocol-versions.ts#L43-L81) - `offeringEveryVersion` and `offering`, the frame rewrite this plan copies"
  - "[code://src/bridges/protocol-versions.test.ts#L70-L143](../../../../src/bridges/protocol-versions.test.ts#L70-L143) - a fake host behind `MultiHostClient`, the pattern for the handshake test"
  - "[code://src/bridges/data.ts#L235-L241](../../../../src/bridges/data.ts#L235-L241) - `subscribeShared`, the one subscribe of a chat channel"
  - "[code://src/bridges/data.ts#L613-L622](../../../../src/bridges/data.ts#L613-L622) - each connect subscribes every followed channel again"
  - "[code://src/bridges/data.ts#L851](../../../../src/bridges/data.ts#L851) - the transport chain: `offering(observing(openSocket))`"
  - "[code://src/resources/sessions/Page.tsx#L225-L241](../../../../src/resources/sessions/Page.tsx#L225-L241) - `OlderTurns`, the \"load older\" button that asks `fetchTurns`"
  - "[code://src/resources/sessions/Page.tsx#L649-L651](../../../../src/resources/sessions/Page.tsx#L649-L651) - the session page shows it when the chat has `turnsNextCursor`"
  - "[code://src/resources/bots/chat/BotChat.tsx#L90-L92](../../../../src/resources/bots/chat/BotChat.tsx#L90-L92) - the bot chat draws its turns with no \"load older\""
  - "[code://src/resources/sessions/facts.tsx#L142](../../../../src/resources/sessions/facts.tsx#L142) - the turn count gains `+` while older turns are not loaded, the pattern for the summary"
  - "[code://src/resources/sessions/Summary.tsx#L60](../../../../src/resources/sessions/Summary.tsx#L60) - the summary's Turns figure, which has no `+`"
---

## Goal

A chat opens with its newest 20 turns, not its whole history.
The first frame of a long chat drops from tens of megabytes to a few, and stays under the host's `clientQueueBytes`.
"Load older" appears above the oldest turn shown, in a session and in a bot chat, and walks back a page at a time.
A reconnect never sends a whole chat either.
ahpw does this now, with the library it has, and drops its own rewrite when the library forwards a view.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

### Searches performed

- `rg -n "subscribe\(" node_modules/@microsoft/agent-host-protocol/dist/client/hosts/*.d.ts` - `MultiHostClient.subscribe(hostId, uri)` and `HostRuntime.subscribe(uri)`, in 1.0.0, 1.1.0 and upstream `main` at `5c4fd945`.
- `rg -n "view|turnsNextCursor|fetchTurns" src` - ahpw sends no view; `OlderTurns`, `HeaderInfo` and `facts` already read `turnsNextCursor`.
- `rg -n "openChannel\(|readOnce" src` - `openChannel` is only for shared files, and no `readOnce` reads a chat; a chat is only subscribed in `subscribeShared`.
- `rg -n "initialSubscriptions|client.reconnect" runtime.ts` at `typescript/v1.1.0` - the runtime sends its whole URI list in `initialize` and in `reconnect`, with no view.
- `rg -n "type: 'snapshot'" handshake.ts` in ahpd - a client behind the oldest buffered action gets a snapshot of each channel, with no view.
- `rg -n "_usesPagedChatHistory|relayChatPageTurns" agentHostProtocolClient.ts` in VS Code - the view and the handshake exclusion apply to chat channels over its relay.

### Runtime path

```
SessionPage follows ahp-chat: -> subscribeShared -> multi.subscribe -> windowing() adds view { turns: 20 } -> host answers newest 20 + turnsNextCursor -> OlderTurns -> fetchTurns -> chat/turnsLoaded -> chatReducer
connect -> runtime initialize/reconnect -> windowing() removes ahp-chat: URIs -> connected event -> snapshot() of each followed chat -> windowed subscribe
```

### Gaps

- No subscribe of a chat names a view, so the host sends every turn and no cursor.
- The handshake asks for whole chats when it falls back to snapshots.
- The bot chat has no "load older".
- The summary's Turns figure reads as the chat's total when only a window is loaded.

## Answers

| What | Source | Task |
| --- | --- | --- |
| ahpw sends a chat view now, before upstream ships one | Softov, 2026-11-29: "another to support the view, like vscode" | 01 |
| A transport rewrite adds the view to `subscribe` frames | Softov, 2026-11-29: "Transport rewrite" | 01 |
| A chat opens with 20 turns | Softov, 2026-11-29: "20 turns" | 01 |
| `initialize` and `reconnect` leave `ahp-chat:` URIs out | Softov, 2026-11-29: "Leave chats out of both" | 02 |
| The view goes on every `ahp-chat:` subscribe, over any connection | (defaulted: issue #156 names chat channels; VS Code limits it to its relay, which ahpw does not have) | 01 |
| A subscribe that already names a view goes as it came | (defaulted: once #639 ships, the caller's view wins) | 01 |
| Session, terminal, file and root channels keep their subscribe as it is | issue #156: "Keep other channels as they are" | 01 |
| The rewrite sits in its own module beside `protocol-versions.ts` | (defaulted: one rewrite per concern, as `offering` is) | 01 |
| A new snapshot after a reconnect starts again at 20 turns, and drops pages loaded before | VS Code `AGENTS.md`: "A new baseline issues a fresh cursor" | 02 |
| The bot chat shows "load older" too | (defaulted: a bot chat is an `ahp-chat:` channel and gets the view) | 03 |
| The summary's Turns figure gains `+` while older turns are not loaded | [`code://src/resources/sessions/facts.tsx#L142`](../../../../src/resources/sessions/facts.tsx#L142) | 04 |

## Proposed architecture

- **Data flow** - `windowing(inner)` wraps the transport outside `offering`; it rewrites `subscribe`, `initialize` and `reconnect` frames and passes every other frame as it came.
- **Event flow** - unchanged: `chat/turnsLoaded`, which ahpd sends after `fetchTurns`, folds older turns into the chat state.
- **State flow** - the chat state holds the window and `turnsNextCursor`; a new snapshot replaces both.
- **Layer responsibilities** - bridges: the rewrite and the transport chain · sessions: `OlderTurns` in its own module, the summary's count · bots: the bot chat's "load older".
- **Source-of-truth files** - [`code://src/bridges/protocol-versions.ts`](../../../../src/bridges/protocol-versions.ts) is the pattern; `src/bridges/chat-view.ts` is the new module.

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - a-chat-subscribe-names-a-view](task-01-a-chat-subscribe-names-a-view.md) | done | - |
| [02 - the-handshake-leaves-chats-out](task-02-the-handshake-leaves-chats-out.md) | done | 01 |
| [03 - a-bot-chat-loads-older-turns](task-03-a-bot-chat-loads-older-turns.md) | done | 01 |
| [04 - the-turn-count-says-there-are-more](task-04-the-turn-count-says-there-are-more.md) | done | 01 |

## Risks and tradeoffs

- The rewrite edits frames the library builds. Tests pin the frame shape, and a frame the rewrite cannot read goes as it came.
- A chat left out of `reconnect` loses its cheap replay. ahpw subscribes it again on every connect, so a snapshot already replaced the replay.
- The runtime still lists a chat it left out of the handshake - task 02 checks that a later `subscribe` and `unsubscribe` of it still work.
- A prompt sent just before a drop could seem lost. The window holds the newest turns and the active turn, so it shows; task 02 checks it by hand.
- A host that ignores `view` sends every turn, as today - AHP makes the view advisory, so nothing breaks.
- A VS Code 1.148 host may answer fewer than 20 turns, as it caps a page at 4 MiB. "Load older" covers the rest.
- A library release may forward `subscribe` options. Then pass `{ view }` at `subscribeShared`, and remove the `subscribe` part of the rewrite.
- The handshake part stays until AHP gives the handshake a view.

## Resume state

- **Done so far:** task 01, the view; task 02, the handshake; task 03, the bot chat; task 04, the count.
- **Next action:** write `implemented.md` and set `status: built`.
- **Open questions:** none.
- **Watch out for:** none left.

## Final verification checklist

- [x] `pnpm typecheck` and `pnpm test` pass.
- [ ] On the Log page, the `subscribe` of a chat carries `view: { turns: 20 }`, and a session's does not. Not run: no live host was reachable.
- [ ] A chat of more than 20 turns opens at its newest 20, with "load older" above them; each click adds up to 50 older turns. Not run: no live host was reachable.
- [ ] A bot chat of more than 20 turns shows "load older". Not run: no live host was reachable.
- [ ] After a restart of ahpd with a chat open, no frame carries the whole chat, and the page shows the newest turns. Not run: no live host was reachable.
- [ ] The summary's Turns figure reads `20+` on a long chat. Not run: no live host was reachable.
