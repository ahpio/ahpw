---
title: Usage opens as a modal for its session
domain: sessions
status: active
priority: medium
created: 2026-12-08
revalidated: 2026-12-08
requires: []
changes: []
creates: []
refs:
  - "[code://src/resources/sessions/Usage.tsx#L163-L174](../../../../src/resources/sessions/Usage.tsx#L163-L174) - `UsageDialog`, the context and plan panel"
  - "[code://src/resources/sessions/Page.tsx#L319-L320](../../../../src/resources/sessions/Page.tsx#L319-L320) - the page's `usageOpen` flag"
  - "[code://src/resources/sessions/Page.tsx#L517](../../../../src/resources/sessions/Page.tsx#L517) - `openUsage`, the handler the readout and the menu call"
  - "[code://src/resources/sessions/Page.tsx#L619](../../../../src/resources/sessions/Page.tsx#L619) - the dialog the page draws"
  - "[code://src/ui/overlay/Modal.tsx#L94-L100](../../../../src/ui/overlay/Modal.tsx#L94-L100) - the Modal is fixed over its nearest positioned parent"
  - "[code://src/resources/sessions/Gallery.tsx#L60-L81](../../../../src/resources/sessions/Gallery.tsx#L60-L81) - the gallery portals its overlay to the body"
  - "[code://src/resources/sessions/ContextRing.tsx#L7-L12](../../../../src/resources/sessions/ContextRing.tsx#L7-L12) - the context readout, one of the two buttons that open Usage"
  - "[code://src/resources/sessions/SessionHeader.tsx#L139](../../../../src/resources/sessions/SessionHeader.tsx#L139) - the Usage item in the header's menu"
  - "[code://src/i18n/en.json#L2193](../../../../src/i18n/en.json#L2193) - the catalog's Usage strings"
---

## Goal

A person opens Usage from a session card and reads that session's context and plan in a modal over the whole window.
The modal names the session it is for.
It does the same in every layout, the Spatial layout included, and never shows another session's data.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

### Searches performed

- `rg "Context window|System prompt and memory|Plan usage" src/i18n/en.json` - the strings are in `sessions/usage`, and `Usage.tsx` reads them.
- `rg "usage" src/resources/sessions` - `Usage.tsx` draws the dialog, and `Page.tsx` opens it from the context ring and the header menu.
- `rg "createPortal" src` - `Gallery.tsx` portals its overlay to `document.body`, for the same reason.
- `rg -n "transform" node_modules/@softov/scena/dist/ui/campus/CampusView.js` - the Spatial layout draws every card inside one transformed world container.

### Runtime path

```
context ring or header's Usage item -> SessionView's openUsage -> usageOpen
  -> UsageDialog -> Modal (position: fixed) -> drawn inside the card's transformed world
```

### Gaps

- The open path keeps its own per-session state, so the data is already the clicked session's. The fault is where the modal is drawn.
- The Modal is `position: fixed`, but the Spatial layout's world container has a CSS transform. A fixed child is then positioned against that container, not the window, so the overlay centers in the world and lands over a different card.
- The title is the word Usage alone, so it does not say which session the figures belong to.
- No test covers the open path, the title or the containing element.

## Answers

| What | Source | Task |
| --- | --- | --- |
| Usage opens as a modal over the whole UI, in every layout | Softov, 2026-12-08: "Wrong card; modal everywhere" | 01 |
| The modal shows the clicked session's data and never another's | Softov, 2026-12-08: "shows that session's data, the one whose button was clicked, never another's" | 01 |
| The modal is titled with the name of the session it is for | Softov, 2026-12-08: "titled with the name of the session it is for" | 01 |
| The title keeps the word Usage and adds the session name as `Usage · {name}` | (defaulted: keeps the panel's name and names the session) | 01 |
| The panel's content and its close behavior stay as today | Softov, 2026-12-08: "Keep its content and its close behavior as today." | 01 |

## Proposed architecture

- **Data flow** - the page reads its own session's usage, then gives that usage and the session's name to the dialog. Nothing reads a shared or focused session.
- **Event flow** - the context ring or the header's Usage item calls the page's `openUsage`, which opens that page's dialog.
- **State flow** - each `SessionView` keeps its own open flag. The dialog is portaled to `document.body`, so no transformed ancestor can contain it.
- **Layer responsibilities** - sessions: the open state, the dialog and its title · `src/ui`: the Modal, unchanged · i18n: the title string in every locale.
- **Source-of-truth files** - [`code://src/resources/sessions/Usage.tsx`](../../../../src/resources/sessions/Usage.tsx) and [`code://src/resources/sessions/Page.tsx`](../../../../src/resources/sessions/Page.tsx).

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - Usage opens for its session](task-01-usage-opens-for-its-session.md) | done | - |
| [02 - The docs and the changelog](task-02-the-docs-and-changelog.md) | todo | 01 |

## Risks and tradeoffs

- A portal loses the dialog's DOM place under the card. Nothing reads that place today, and the gallery already works this way.
- The title adds a translated string. Every locale gets it, and the locale test fails if one is missing.
- The fix is in ahpw's own dialog, not in scena's layout. Other fixed overlays in a card keep the same fault until they are fixed the same way.

## Resume state

- **Done so far:** task 01 on 2026-12-08. The dialog is portaled to the body, titled with the session's name, and each page keeps its own open flag.
- **Next action:** [task-02-the-docs-and-changelog.md](task-02-the-docs-and-changelog.md).
- **Open questions:** none.
- **Watch out for:** the open state is already per session, so do not add a new shared store for it. Fix the containing element and make the title name the session.

## Final verification checklist

- [ ] `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- [ ] Opening Usage from session B while session A is focused shows B's data and B's name.
- [ ] The panel is a modal over the window in the Spatial layout too.
- [ ] The docs and the changelog describe the panel's title and its place.
