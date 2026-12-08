---
title: The docs and the changelog
status: done
depends:
  - task-01-usage-opens-for-its-session.md
layer: "docs"
refs:
  - "[code://docs/subjects/SESSIONS.md#L130](../../../../../docs/subjects/SESSIONS.md#L130) - the composer paragraph that names the context readout"
  - "[code://CHANGELOG.md#L8](../../../../../CHANGELOG.md#L8) - the Unreleased section"
---

## Objective

The docs say that Usage opens over the page, titled with the session's name, and the changelog records the fix for the Spatial layout.

## Files

- `UPDATE: docs/subjects/SESSIONS.md:130` - say that the context readout and the header's Usage item open the session's Usage modal.
- `UPDATE: CHANGELOG.md:8` - add a Fixed entry under Unreleased.

## Steps

1. Add one line under the composer's readout paragraph in `SESSIONS.md`.
2. Say the click opens the session's Usage panel over the page, titled with the session's name.
3. Add a Fixed entry under `Unreleased` in `CHANGELOG.md`.
4. Name the Spatial fault and the per-session title in the entry.
5. Leave `docs/subjects/USAGE.md` as it is: it describes the usage records list, not this panel.

## Validation

- `node ~/.claude/skills/do-spec/scripts/lint-prose.mjs .project/plans/sessions/20261208-0757-usage-opens-as-a-modal` passes.
- The new doc paragraph is one line, with no em dash.
- The changelog entry names the panel, the layout and the title.

## Resume

Done 2026-12-08. `SESSIONS.md` names the two buttons and says the panel shows over the page with the session's name. The changelog's Fixed section records the Spatial fault.
