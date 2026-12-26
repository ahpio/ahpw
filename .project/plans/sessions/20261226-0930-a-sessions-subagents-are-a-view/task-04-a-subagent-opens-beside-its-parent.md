---
title: A subagent opens beside its parent
status: todo
depends: ["task-01-the-subagents-are-a-view-beside-the-session.md"]
layer: "ahpw sessions"
refs:
  - "[code://src/resources/sessions/focus.ts#L5](../../../../src/resources/sessions/focus.ts#L5) - `sessionKey`, which names a host and a session only"
  - "[code://src/resources/sessions/index.ts#L322-L356](../../../../src/resources/sessions/index.ts#L322-L356) - `ahp.openSession`, which keeps the chat in the store"
  - "[code://src/resources/sessions/Page.tsx#L467-L474](../../../../src/resources/sessions/Page.tsx#L467-L474) - `openSubagent`, which swaps the chat in place"
---

## Objective

A subagent opens as a page of its own, beside the page its parent is on.
The parent keeps the chat it was reading, so the two are read together.

## Files

- `UPDATE: src/resources/sessions/focus.ts:5` - `sessionKey` takes an optional chat, which it adds to the key.
- `UPDATE: src/resources/sessions/index.ts:322-356` - `ahp.openSession` keys the page by its chat when it is asked for one place.
- `UPDATE: src/resources/sessions/Page.tsx:467-474` - the page prefers the chat its mount names over the one the store holds.
- `UPDATE: src/resources/sessions/SubagentsView.tsx` - a row opens its subagent in the other place.
- `UPDATE: src/resources/sessions/focus.test.ts` - the key of a page that names a chat.

## Steps

1. Give `sessionKey` an optional chat, and keep today's key for a call that names none.
2. Read the chat from the mount's resource in `SessionPage`, and fall back to the store.
3. Give `ahp.openSession` a `detach` argument, which keys the page by its chat.
4. Open a subagent in the place the parent is not on, as the layout menu's Open to the side does.
5. Leave `openSubagent` as it is for a click in the chat, which still swaps the chat in place.
6. Add the row's menu item that detaches the subagent.

## Validation

- `src/resources/sessions/focus.test.ts` covers the key with and without a chat.
- `pnpm -s typecheck`, `pnpm -s test` and `pnpm -s build` pass.
- By hand: a subagent opens beside its parent, and the parent keeps its own chat.

## Resume

