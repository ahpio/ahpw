---
title: The session views follow only the session focused in main
status: open
date: 2026-12-07
severity: minor
refs:
  - git://d018bea - the commit of ahpw the facts were checked at
  - "[code://src/resources/sessions/focus.ts#L20-L36](../../src/resources/sessions/focus.ts#L20-L36) - `followFocus` sets `ACTIVE_SESSION` from the tab focused in `main` only"
  - "[code://src/resources/sessions/index.ts#L302-L310](../../src/resources/sessions/index.ts#L302-L310) - a session opened in the right sidebar does not become the focused session"
  - "[code://src/resources/sessions/active.ts#L16-L24](../../src/resources/sessions/active.ts#L16-L24) - `useActiveSession`, which the MCP servers view reads"
---

## Symptom

Softov had three sessions open on 2026-12-07: two in `main` and one in the right sidebar.
He clicked the session in the right sidebar.
The MCP servers view still showed the servers of the session focused in `main`.

## Cause

The session views, the MCP servers view among them, read `ACTIVE_SESSION`.
`followFocus` sets it from the tab focused in `main`, and from no other surface.
A session opened in the right sidebar is drawn beside the focused session and does not become it, as the code says on purpose.
So a click in the right sidebar changes nothing the views read.

## Impact

A person reads or changes the MCP servers, and the other session views, of a session other than the one they are working in.
A switch flipped there acts on the session in `main`.

## Workaround

Move the session into `main`, or focus its tab there.

## Fix

- **A.** `ACTIVE_SESSION` follows the session last focused in any surface, the right sidebar included.
- **B.** It stays on `main`, and each session view names the session it shows, so a person sees which one it is.
- **C.** A session view in the right sidebar follows the session in that sidebar, and one in the left follows `main`.
