---
title: A mockup of tags
status: done
depends: []
layer: "agents, connectors, usage"
refs:
  - "[code://src/resources/agents/AgentForm.tsx](../../../../src/resources/agents/AgentForm.tsx) - the agent form today"
  - "[code://src/resources/usage/Explorer.tsx](../../../../src/resources/usage/Explorer.tsx) - the usage list today"
---

## Objective

Softov approves a mockup of tags before the code.

## Files

- `CREATE: .scratch/mockups/tags.html` - the six states, with scena's `SchemaForm` rendered to HTML and ahpw's own styles.
- `CREATE: .scratch/mockups/tags.mjs` - the screenshots at 1280 and 760, light and dark.
- `CREATE: .scratch/mockups/tags-render.mjs` - renders scena's `SchemaForm` with a Tags field through Vite.
- `CREATE: .scratch/mockups/tags-page.mjs` - builds the page from the rendered forms.

## Steps

1. Render the agent and connector forms with a Tags field through scena's `SchemaForm`.
2. Draw the Group menu with "By tag", the lists by tag and by user and tag, and a record's tags.
3. Show it at 1280 and 760 wide, in light and dark, and send the screenshots to Softov.

## Validation

- Softov approves the mockup.

## Resume

Done on 2026-11-21. Softov approved it as drawn. On 2026-11-22 the "None" row was confirmed: the ahpd plan makes the host send it.
