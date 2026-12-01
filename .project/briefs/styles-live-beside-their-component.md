---
title: The last raw elements become components
created: 2026-11-05
refs:
  - git://ddbb8c0 - the commit of this repository the facts were checked at
  - git://65cc977 - the last commit that holds this brief as "Styles live beside their component, and components come from scena", before the split was built
  - git://7085077 - the commit that moved the page CSS beside its components
  - "[code://src/style/app.css](../../src/style/app.css) - 116 lines: theme tokens, the page frame and four overrides of scena classes"
  - "[code://src/ui/index.ts](../../src/ui/index.ts) - ahpw's kit of components, copied from scena"
---

# The last raw elements become components

Softov wants ahpw's pages built from components, with each style beside its component.
The CSS split is built: `app.css` went from 5,317 lines to 116.
Ten raw elements are left, where the kit may have a component.

## What ahpw has today

- [`app.css`](../../src/style/app.css) keeps the theme tokens, the page frame and four rules that override scena classes.
- The four rules style the activity bar, the layout mounts, a popup's action list and the layout toggles.
- Outside `src/ui`, 155 `.tsx` files draw 226 `Button`s and 4 raw `<button>`s. They also draw 3 raw `<details>`, 1 `<table>` and 2 `<input>`s.
- The raw elements are in these places:

| File | Line |
|---|---|
| [`clients/Page.tsx`](../../src/resources/clients/Page.tsx#L130) | 130 |
| [`computers/Page.tsx`](../../src/resources/computers/Page.tsx#L156) | 156 |
| [`connectors/Overview.tsx`](../../src/resources/connectors/Overview.tsx#L56) | 56 |
| [`files/DiffPage.tsx`](../../src/resources/files/DiffPage.tsx#L88) | 88 |
| [`sessions/Composer.tsx`](../../src/resources/sessions/Composer.tsx#L546) | 546 |
| [`sessions/New.tsx`](../../src/resources/sessions/New.tsx#L605) | 605 |
| [`dock/DockLayer.tsx`](../../src/shell/dock/DockLayer.tsx#L457) | 457, 493, 540 |
| [`notify/ConfirmDialog.tsx`](../../src/shell/notify/ConfirmDialog.tsx#L51) | 51 |

## Who writes

- No open branch of ahpw changes these files.

## The change

- A raw element that a kit component covers becomes that component, and the rules that styled it go.
- A raw element that stays is listed, with the reason.
- An override of a scena class that is not part of the page frame moves beside the component that needs it.

## Open points

- Some raw elements may be on purpose, such as the composer's round Send button. The plan lists each one that stays.
