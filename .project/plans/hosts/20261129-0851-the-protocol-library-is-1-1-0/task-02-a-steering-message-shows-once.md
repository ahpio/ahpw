---
title: A steering message shows once
status: done
depends: [task-01-the-dependency-is-1-1-0.md]
layer: "sessions"
refs:
  - "[code://src/resources/sessions/Composer.tsx#L105-L112](../../../../src/resources/sessions/Composer.tsx#L105-L112) - the props `queued` and `steering`"
  - "[code://src/resources/sessions/Composer.tsx#L163](../../../../src/resources/sessions/Composer.tsx#L163) - `queued` is `held` as it came"
  - "[code://src/resources/sessions/Composer.tsx#L446](../../../../src/resources/sessions/Composer.tsx#L446) - the folded composer counts queued entries and the steering entry"
  - "[code://src/resources/sessions/Composer.tsx#L483-L500](../../../../src/resources/sessions/Composer.tsx#L483-L500) - the queue draws the steering entry, then each queued entry"
  - https://github.com/microsoft/agent-host-protocol/blob/typescript/v1.1.0/clients/typescript/CHANGELOG.md - "Store steering and queued input in one `queuedMessages` list with optional `PendingMessage.kind`"
---

## Objective

The composer's queue shows a steering message once, under the steering pill, from a 1.0.0 host and from a 1.1.0 host.
The folded composer's waiting count counts it once.

## Files

- `UPDATE: src/resources/sessions/Composer.tsx:163` - `queued` keeps only entries whose `kind` is absent or `queued`; `steering` is the entry with `kind: 'steering'`, else the `steering` prop.
- `CREATE: src/resources/sessions/pending.test.ts` - the split of a 1.0.0 state and of a 1.1.0 state.
- `CREATE: src/resources/sessions/pending.ts` - `pendingOf(queued, steering)`, the split, so the test reads it without React.

## Steps

1. Write `pendingOf(queued, steering)` in `pending.ts`, returning `{ queued, steering }`.
2. Keep in `queued` each entry with no `kind` or with `kind: 'queued'`.
3. Make `steering` the first entry with `kind: 'steering'`, else the given `steering`.
4. Call `pendingOf` in `Composer` at line 163, and use its two values in the rest of the component.
5. Keep the props of `Composer` as they are, so `Page.tsx` and `BotChat.tsx` do not change.
6. Write the cases in `pending.test.ts`.

## Validation

- Check these cases in `pending.test.ts`:
  - A 1.0.0 state with two queued entries and a `steeringMessage` gives two queued and one steering.
  - A 1.1.0 state holds a queued entry and a steering entry in `queuedMessages`. It gives one queued and one steering.
  - An entry with no `kind` counts as queued.
- `pnpm test` passes.
- By hand against ahpd 0.16: steer a running turn, and see one steering row and a waiting count of 1.

## Resume

Done. `pending.ts` holds `pendingOf(queued, steering)`: `queued` keeps entries with no `kind` or with `kind: 'queued'`, and `steering` is the first entry with `kind: 'steering'`, else the given steering message. `Composer` calls it where it took `held ?? []`, and keeps its props, so `Page.tsx` and `BotChat.tsx` did not change. `pending.test.ts` covers the 1.0.0 state, the 1.1.0 state and an entry with no `kind`. `pnpm typecheck` and `pnpm test` pass. The by-hand check against ahpd 0.16 was not run: no live host is reachable from this worktree.
