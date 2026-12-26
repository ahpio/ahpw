---
title: The wizard page and its frame
status: done
depends: ["task-01-the-setup-state-and-the-empty-window.md"]
layer: "shell"
refs:
  - "[code://src/resources/host/index.ts#L70-L80](../../../../src/resources/host/index.ts#L70-L80) - the pattern for a component registered as a page and opened on `main`"
  - "[code://src/ui/layout/Page.tsx](../../../../src/ui/layout/Page.tsx) - the page frame the screens sit in"
  - "[code://src/ui/control/Button.tsx](../../../../src/ui/control/Button.tsx) - Back, Next and Skip"
---

## Objective

The wizard is a page in the main area with six screens, one question each.
Back, Next and Skip work from the first screen to the last, and a progress row says where you are.

## Files

- `CREATE: src/shell/setup/Setup.tsx` - the page, the screen list, the frame and its buttons.
- `CREATE: src/shell/setup/setup.css` - the page's own spacing, nothing the kit already draws.
- `UPDATE: src/shell/setup/setup.ts` - register the `SetupPage` component and open it as a tab.
- `UPDATE: src/i18n/en.json` - the screens' titles, their lines, and the three buttons.
- `UPDATE: src/i18n/es.json` - the same block in Spanish.
- `UPDATE: src/i18n/pt.json` - the same block in Portuguese.

## Steps

1. Register `SetupPage` with `scena.components.register`, in the `page` category, loaded on demand.
2. Open it with `scena.surfaces.open` on `main`, under the key `shell:setup`, with the wizard's title.
3. Hold the screen index in the component, since the wizard is one visit and keeps nothing.
4. Draw the question, its answer and the three buttons in a `Page`, with a row of dots for the screens.
5. Make Next move on, Back move back, and the last screen's Next finish, which task 05 fills.
6. Make Skip call `fullWindow`, write the mark, and close the tab.
7. Close the tab on a person's own close, which is the same as a skip.
8. Give every screen the same component contract, so a screen is one function of the answers.

## Validation

- `src/shell/setup/Setup.test.ts`: the frame moves between screens, and a skip leaves the full window and the mark.
- `pnpm typecheck` and `pnpm test` pass.
- By hand: the tab opens on a clean browser, and the keyboard reaches every button.

## Resume
