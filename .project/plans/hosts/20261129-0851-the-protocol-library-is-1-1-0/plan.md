---
title: The protocol library is 1.1.0
domain: hosts
status: built
priority: medium
created: 2026-11-29
revalidated: 2026-11-29
requires: []
changes: []
creates: []
decisions: []
refs:
  - npm://@microsoft/agent-host-protocol@1.1.0 - the release ahpw moves to; `PROTOCOL_VERSION` is `1.1.0`, `SUPPORTED_PROTOCOL_VERSIONS` is still `1.0.0` and `0.9.0`
  - npm://@ahpd/sdk@0.16.0-rc.2 - ahpw's dev dependency, which already depends on `@microsoft/agent-host-protocol` 1.1.0
  - https://github.com/microsoft/agent-host-protocol/blob/typescript/v1.1.0/clients/typescript/CHANGELOG.md - what 1.1.0 adds and changes
  - "[code://package.json#L92](../../../../package.json#L92) - the specifier `^1.0.0`"
  - "[code://pnpm-lock.yaml#L105-L107](../../../../pnpm-lock.yaml#L105-L107) - ahpw resolves 1.0.0, while `@ahpd/sdk` resolves 1.1.0, so the lockfile holds both"
  - "[code://src/bridges/protocol-versions.ts#L30-L36](../../../../src/bridges/protocol-versions.ts#L30-L36) - `OFFERED_PROTOCOL_VERSIONS`, built from the library's supported list"
  - "[code://src/bridges/protocol-versions.test.ts#L31-L33](../../../../src/bridges/protocol-versions.test.ts#L31-L33) - the test that pins the offered order"
  - "[code://src/resources/sessions/Composer.tsx#L105-L112](../../../../src/resources/sessions/Composer.tsx#L105-L112) - the composer takes `queued` and `steering` apart"
  - "[code://src/resources/sessions/Composer.tsx#L483-L500](../../../../src/resources/sessions/Composer.tsx#L483-L500) - the queue draws the steering entry, then every queued entry"
  - "[code://src/resources/sessions/Page.tsx#L613-L614](../../../../src/resources/sessions/Page.tsx#L613-L614) - the session page passes `queuedMessages` and `steeringMessage`"
  - "[code://src/resources/bots/chat/BotChat.tsx#L142-L143](../../../../src/resources/bots/chat/BotChat.tsx#L142-L143) - the bot chat passes them the same way"
  - "[code://src/resources/canvases/canvases.ts#L23-L31](../../../../src/resources/canvases/canvases.ts#L23-L31) - `canvasUriOf` already reads `uri` from 1.1.0 and `url` from 1.0.0"
---

## Goal

ahpw builds on `@microsoft/agent-host-protocol` 1.1.0, the release `@ahpd/sdk` 0.16 already uses.
The page then carries one copy of the protocol library, not two.
A host that speaks AHP 1.1.0 is offered 1.1.0 and answers with it.
A steering message shows once in the composer's queue.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

### Searches performed

- `rg -n "agent-host-protocol" pnpm-lock.yaml` - two versions: ahpw's 1.0.0 and the SDK's 1.1.0.
- `git diff typescript/v1.0.0 typescript/v1.1.0 -- clients/typescript/src` in `/github/agent-host-protocol` - four files: the canvas `url` to `uri` check, the rejected envelopes the state mirrors skip, and a comment.
- `rg -n "ChatPendingMessageSet" -A20 dist/types/channels-chat/reducer.js` in 1.1.0 - a steering entry goes into `queuedMessages` with `kind: 'steering'`, and is mirrored in `steeringMessage`.
- `rg -n "steeringMessage|queuedMessages" src` - the composer draws both, so 1.1.0 draws a steering entry twice and counts it twice.
- `rg -n "CanvasState|\.url" src/resources/canvases` - `canvasUriOf` reads both names already.
- `rg -n "protocolVersion" src` - the agreed version is only shown, in the status bar, the host info and the client list.
- `rg -n "ahp-annotations|flowControl|channel/frame" src` - nothing: ahpw reads no annotations channel and no windowed subscription.

### Runtime path

```
package.json -> pnpm-lock.yaml (one copy) -> chatReducer folds chat/pendingMessageSet -> Composer queue
OFFERED_PROTOCOL_VERSIONS -> offering() rewrites initialize -> host answers its version -> Status "AHP 1.1.0"
```

### Gaps

- ahpw pins 1.0.0, so the bundle holds 1.0.0 and the SDK's 1.1.0.
- ahpw never offers 1.1.0, because the library's supported list stops at 1.0.0.
- The composer takes `queuedMessages` as only queued entries, which 1.1.0 no longer holds.

## Answers

| What | Source | Task |
| --- | --- | --- |
| ahpw moves to `@microsoft/agent-host-protocol` 1.1.0 | Softov, 2026-11-29: "I need two plans. one for the update 1.1.0" | 01 |
| `initialize` offers `1.1.0`, `1.0.0`, `0.10.0`, `0.9.0`, in that order | Softov, 2026-11-29: "Offer 1.1.0 first" | 03 |
| The specifier is `^1.1.0` | (defaulted: the floor is the release the code needs) | 01 |
| The queue reads steering from `queuedMessages` by `kind`, and from `steeringMessage` when no entry has that kind | (defaulted: a 1.0.0 host sends only `steeringMessage`, a 1.1.0 host sends both) | 02 |
| The canvas code stays as it is | [`code://src/resources/canvases/canvases.ts#L23-L31`](../../../../src/resources/canvases/canvases.ts#L23-L31) | - |

## Proposed architecture

- **Data flow** - the lockfile resolves one `@microsoft/agent-host-protocol`, 1.1.0, for ahpw and for `@ahpd/sdk`.
- **State flow** - the 1.1.0 `chatReducer` folds every pending message into `queuedMessages`; the composer splits it by `kind`.
- **Layer responsibilities** - bridges: the offered versions · sessions: the composer's queue.
- **Source-of-truth files** - [`code://src/bridges/protocol-versions.ts`](../../../../src/bridges/protocol-versions.ts), [`code://src/resources/sessions/Composer.tsx`](../../../../src/resources/sessions/Composer.tsx)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - the-dependency-is-1-1-0](task-01-the-dependency-is-1-1-0.md) | done | - |
| [02 - a-steering-message-shows-once](task-02-a-steering-message-shows-once.md) | done | 01 |
| [03 - initialize-offers-1-1-0](task-03-initialize-offers-1-1-0.md) | done | 01 |

## Risks and tradeoffs

- A 1.0.0 host offered 1.1.0 may answer 1.1.0, as 1.1.0 is in its caret range. The wire is additive and ahpw only shows the version, so this is accepted.
- `tsc -b` may find more type changes than the searches show - task 01 fixes each one and lists it in its *Resume*.
- `node_modules` holds `@ahpd/sdk` 0.15.0 while `package.json` asks for 0.16.0-rc.2 - task 01 starts with `pnpm install`, so the checks run against the lockfile.

## Resume state

- **Done so far:** task 01, the dependency is 1.1.0; task 02, a steering message shows once; task 03, initialize offers 1.1.0.
- **Next action:** write `implemented.md` and set `status: built`.
- **Open questions:** none.
- **Watch out for:** none left.

## Final verification checklist

- [x] `pnpm-lock.yaml` holds one `@microsoft/agent-host-protocol`, 1.1.0.
- [x] `pnpm typecheck` and `pnpm test` pass.
- [ ] Against ahpd 0.16, the status bar reads `AHP 1.1.0`. Not run: no live host was reachable.
- [ ] A steering message sent while a turn runs shows once, and the folded composer counts it once. Not run: no live host was reachable.
- [ ] Against VS Code 1.148's host, the status bar reads `AHP 1.1.0`. Not run: no live host was reachable.
- [ ] Against VS Code 1.141's host, ahpw still connects with `0.10.0`. Not run: no live host was reachable.
