---
title: The first window is set up by a wizard
status: implemented
implemented: 2026-12-26
pr: 230
---

# What was built

The wizard asks seven questions in an empty window and builds the window from the answers.

| File | What it holds |
| --- | --- |
| `src/shell/setup/setup.ts` | The mark per host, the empty window, the full one, start, skip, finish, and `ahp.setup` |
| `src/shell/setup/aims.ts` | What a person came for, and the items and views each answer shows |
| `src/shell/setup/screens.tsx` | The seven screens, each writing through a setting's own writer |
| `src/shell/setup/SetupPage.tsx` | The frame: the head, the question, the dots and the three buttons |
| `src/shell/notify/wish.ts` | The alerts and push answers, kept until the browser can be asked |

# What changed from the plan

- Task 03 proposed `Swatches` for the theme. A `ThemeDefinition` carries no colour, so the themes are `ChoiceCards` like the languages.
- The wizard has no CSS of its own. The frame is `Page`, `PageHead`, `Blocks`, `Divider` and `Row`, and the questions are `Group`, `ChoiceCards`, `Segments` and `CheckBox`.
- `src/ui/layout/Page.css` now measures a horizontal divider's full width against the page less both gutters, as it already did for a table. A plain `width: 100%` under the gutter margins scrolled every page sideways.
- The empty window is held while the wizard is open. An activity item mounts when what it lists arrives, so the host's own items landed after the bar was emptied and filled it again. `startSetup` watches `scena:mount:opened` and hides each new item until the wizard closes.
- `ui.wantsAlerts` and `ui.wantsPush` joined the Notifications section of the Interface settings, since every browser setting belongs to exactly one section.
- `Setup.tsx` is `SetupPage.tsx`: a source file may not differ from another only by case and extension, and `setup.ts` sits beside it.

# What is still open

- The defaults the brief lists, starting with `ui.canvasAutoOpen`, are not this plan.
- The hosts, the default agent and the folder are still deferred, as the brief left them.
- Nothing asks a second host in the same window its own questions yet.
