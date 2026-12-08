---
title: The docs and changelog say which session the views follow
status: done
depends: [task-01-follow-focus-across-surfaces.md]
layer: "docs"
refs:
  - "[code://src/resources/sessions/focus.ts](../../../../src/resources/sessions/focus.ts) - the rule the docs describe"
---

## Objective

The docs and the changelog say that the session views follow the session last focused in the main area or the right sidebar.

## Files

- `UPDATE: docs/subjects/SESSIONS.md:134` - the Session tab follows the last focused session.
- `UPDATE: docs/subjects/CHANGES.md:7` - Changes follows the last focused session.
- `UPDATE: docs/use/WINDOW.md:65` - the right sidebar panes follow the last focused session.
- `UPDATE: CHANGELOG.md` - an entry under Unreleased, Changed.

## Steps

1. Say in `SESSIONS.md` that the Session tab shows the session last focused in either surface.
2. Say the same for Changes in `CHANGES.md`.
3. Say the same for the right sidebar panes in `WINDOW.md`.
4. Add a Changed entry to `CHANGELOG.md`, naming the panels that follow the focus.

## Validation

- The three docs pass `lint-prose.mjs`.
- The changelog bullet keeps the file's convention of a bold heading and a sentence, which the linter counts as one long sentence. Every entry in the section has that finding.
- The changelog entry has no em dash and no attribution trailer.

## Resume

Done on 2026-12-08. The three docs and the changelog say the views follow the session last focused in either surface.
