---
title: A sent picture is a thumbnail
status: done
depends:
  - task-01-the-pictures-of-a-chat.md
layer: "ahpw sessions"
refs:
  - "[code://src/resources/sessions/Page.tsx](../../../../src/resources/sessions/Page.tsx) - `SentAttachments` and the page that holds the turns"
---

## Objective

A sent picture is drawn as a thumbnail over its message, with the picture's menu.

## Files

- `CREATE: src/resources/sessions/Thumbnail.tsx` - the thumbnail, its read, and the picture's menu.
- `CREATE: src/resources/sessions/picture-menu.ts` - the menu rows and what each does.
- `CREATE: src/resources/sessions/pictures.css` - the thumbnail's and the gallery's styles.
- `UPDATE: src/resources/sessions/Page.tsx` - a context with the chat's pictures; `SentAttachments` draws thumbnails.
- `UPDATE: src/i18n/en.json` - the menu rows and labels.
- `UPDATE: src/i18n/es.json` - the menu rows and labels.
- `UPDATE: src/i18n/pt.json` - the menu rows and labels.
- `CREATE: src/resources/sessions/picture-menu.test.ts` - tests for the rows.
- `UPDATE: src/ui/control/CopyButton.tsx` - `copyImage`, beside `copyText`.

## Steps

1. Provide the chat's pictures, the host and the page's file reads through a context.
2. Draw a thumbnail for each picture in `SentAttachments`.
3. Open the picture's menu on a right click, with the rows the plan's *Answers* set.

## Validation

- `AHPW_SCENA=/github/scena pnpm test` passes.

## Resume

Done 2026-12-05.
