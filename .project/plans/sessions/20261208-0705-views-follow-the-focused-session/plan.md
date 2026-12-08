---
title: The session views follow the last focused session
domain: sessions
status: active
priority: medium
created: 2026-12-08
revalidated: 2026-12-08
requires: []
changes: []
creates: []
refs:
  - git://b127cef - the commit of ahpw this plan was checked at
  - "[code://src/resources/sessions/focus.ts#L20-L37](../../../../src/resources/sessions/focus.ts#L20-L37) - `followFocus` reads the tab focused in `main` only"
  - "[code://src/resources/sessions/index.ts#L294-L312](../../../../src/resources/sessions/index.ts#L294-L312) - `ahp.openSession` opens a session in the right sidebar without making it active"
  - "[code://src/resources/sessions/Page.tsx#L279-L296](../../../../src/resources/sessions/Page.tsx#L279-L296) - a pointer in a session page focuses its tab in `main` only"
  - "[code://src/resources/sessions/active.ts#L16-L24](../../../../src/resources/sessions/active.ts#L16-L24) - `useActiveSession`, the view the session panels read"
  - "[code://src/resources/sessions/state.ts#L4-L9](../../../../src/resources/sessions/state.ts#L4-L9) - `ACTIVE_SESSION`, the one source of the active session"
  - npm://@softov/scena@0.10.4 - `scena:mount:focused`, which every tab click and `surfaces.focus` emits, and `SurfaceLayoutState.activeContainerKey`
---

## Goal

The session panels follow the session a person focused last, in the main area or in the right sidebar.
A click on a session tab in the right sidebar, or inside its page, makes its session active.
A click on a session tab in main, or inside its page, makes that session active again.
Any other focused tab leaves the active session in place.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

### Searches performed

- `rg "ACTIVE_SESSION" src` - `SessionPage` and `ahp.openSession` write it; Details, Changes, Files, Tools, MCP servers, Plugins, the session list and alerts read it.
- `rg "activeContainerKey" src` - only `SessionPage` writes a session key through the layout directly.
- `rg "mount:focused|surfaces.focus" node_modules/@softov/scena/dist` - every tab click calls `surfaces.focus`, which emits `scena:mount:focused`.

### Runtime path

```
tab click -> surfaces.focus(key) -> scena:mount:focused -> followFocus -> ACTIVE_SESSION -> Details, Changes, Files, Tools, MCP servers, Plugins
pointer in a session page -> surfaces.focus(key) -> the same path
```

### Gaps

- `followFocus` reads `layout.surfaces.main` only, so a session focused in the right sidebar never becomes active.
- `SessionPage` focuses its tab in `main` only, so a pointer in a session page in the right sidebar does nothing.

## Answers

| What | Source | Task |
| --- | --- | --- |
| `ACTIVE_SESSION` follows the session last focused in any surface, the right sidebar included. | Softov, 2026-12-08: "Follow the last focused session" | 01 |
| A focused tab that is not a session leaves the last active session in place. | Softov, 2026-12-08: "A focused tab that is not a session leaves the last session in place, as today." | 01 |
| A pointer down inside a session page focuses that session, wherever its tab is. | Softov, 2026-12-08: "clicking into it" | 01 |
| Opening a session in the right sidebar makes it active, because the open focuses its tab. | `(defaulted: the open focuses the new tab, and one rule follows every focus)` | 01 |
| On a reload before any focus, the session active in main is the active one. | `(defaulted: the seed reads main's active tab, as followFocus does today)` | 01 |

## Proposed architecture

- **Data flow** - `scena:mount:focused` carries the key of the last focused mount. A `session:<host>:<resource>` key gives the active session.
- **Event flow** - a tab click or `surfaces.focus` emits `scena:mount:focused`, and `followFocus` writes `ACTIVE_SESSION` when the key is a session.
- **State flow** - `ACTIVE_SESSION` stays the one source for every session panel.
- **Layer responsibilities** - `src/resources/sessions/`: the focus listener, the seed, and the page's pointer handler.
- **Source-of-truth files** - [`code://src/resources/sessions/state.ts`](../../../../src/resources/sessions/state.ts)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - follow focus across surfaces](task-01-follow-focus-across-surfaces.md) | done | - |
| [02 - say which session the views follow](task-02-say-which-session-the-views-follow.md) | todo | 01 |

## Risks and tradeoffs

- A session opened in the right sidebar becomes active, so its panels change with it. The answer permits this, and the defaulted row records it.
- Every focus event calls `followFocus`, including a focus on the same session. It writes only when the value differs.
- The event carries no surface. A mount key is unique in scena, so the key alone names the session.

## Resume state

- **Done so far:** task 01, on 2026-12-08.
- **Next action:** [task-02-say-which-session-the-views-follow.md](task-02-say-which-session-the-views-follow.md).
- **Open questions:** none.
- **Watch out for:** `sessionOfKey` must answer null for a view key such as `session:mcp`.

## Final verification checklist

- [ ] A session focused in the right sidebar becomes `ACTIVE_SESSION`.
- [ ] A session focused in main after it becomes `ACTIVE_SESSION` again.
- [ ] A focused tab that is not a session leaves the active session.
- [ ] `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
