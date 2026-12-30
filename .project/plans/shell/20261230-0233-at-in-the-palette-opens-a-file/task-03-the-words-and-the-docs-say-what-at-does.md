---
title: The words and the docs say what at does
status: done
depends: ["task-02-at-in-the-palette-finds-and-opens-a-file.md"]
layer: "ahpw docs"
refs:
  - "[code://docs/use/PALETTE.md](../../../../docs/use/PALETTE.md) - the palette's user doc"
  - "[code://docs/subjects/FILES.md](../../../../docs/subjects/FILES.md) - where a file opens from"
---

## Objective

The box of the palette says that `@` opens a file, in en, es and pt.
The user docs and the changelog say what `@` lists and where a file opens.

## Files

- `UPDATE: src/i18n/en.json` - the box's words, and the rows that search, ask for a path, or cannot read a folder.
- `UPDATE: src/i18n/es.json` - the same keys.
- `UPDATE: src/i18n/pt.json` - the same keys.
- `UPDATE: docs/use/PALETTE.md` - a Files section.
- `UPDATE: docs/subjects/FILES.md` - the palette is a way to open a file.
- `UPDATE: CHANGELOG.md` - an entry under Unreleased.

## Steps

1. Add `shell/palette/files/*` and change `shell/palette/placeholder` in the three locales.
2. Write the Files section of `PALETTE.md`, with a table of what each text lists.
3. Add the palette to where a file opens from in `FILES.md`.
4. Add the changelog entry under Added.

## Validation

- `pnpm -s test` passes, the tests of the locales among them.
- By hand: the box shows the new words in each language.

## Resume

Built on 2026-12-30.
