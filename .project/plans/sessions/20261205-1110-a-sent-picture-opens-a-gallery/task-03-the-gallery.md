---
title: The gallery
status: done
depends:
  - task-02-a-sent-picture-is-a-thumbnail.md
layer: "ahpw sessions, files"
refs:
  - "[code://src/resources/files/ImagePage.tsx](../../../../src/resources/files/ImagePage.tsx) - `Zoomable`, which moves to its own module"
---

## Objective

A click on a thumbnail opens the gallery over the page, at that picture.

## Files

- `CREATE: src/resources/files/Zoomable.tsx` - the zoom and pan, out of the image page.
- `UPDATE: src/resources/files/ImagePage.tsx` - uses `Zoomable` from its module.
- `CREATE: src/resources/sessions/Gallery.tsx` - the gallery.
- `UPDATE: src/resources/sessions/Page.tsx` - opens the gallery from a thumbnail.
- `UPDATE: src/resources/sessions/Attached.tsx` - a picture in the composer opens the gallery.
- `CREATE: src/resources/sessions/Gallery.test.ts` - tests for the moves, the keys and the warning.

## Steps

1. Move `Zoomable` to its own module, and import it in the image page.
2. Draw the gallery: the picture, the counter, the arrows, the strip and the close.
3. Move with the arrows and the keys, and close with Escape.
4. Show a warning for a picture that does not draw.
5. Open the picture's menu in the gallery.
6. Open the gallery from a thumbnail, and from a picture in the composer.

## Validation

- `AHPW_SCENA=/github/scena pnpm test` passes, with `Gallery.test.ts`.

## Resume

Done 2026-12-05.
