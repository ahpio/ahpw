---
title: A sent picture opens a gallery - implemented
date: 2026-12-05
refs:
  - git://5d8c3d0 - the merge of PR 176, which ships it
  - "[code://src/resources/sessions/pictures.ts](../../../../src/resources/sessions/pictures.ts)"
  - "[code://src/resources/sessions/picture-menu.ts](../../../../src/resources/sessions/picture-menu.ts)"
  - "[code://src/resources/sessions/Thumbnail.tsx](../../../../src/resources/sessions/Thumbnail.tsx)"
  - "[code://src/resources/sessions/Gallery.tsx](../../../../src/resources/sessions/Gallery.tsx)"
  - "[code://src/resources/files/Zoomable.tsx](../../../../src/resources/files/Zoomable.tsx)"
  - "[code://src/ui/control/CopyButton.tsx](../../../../src/ui/control/CopyButton.tsx)"
---

A picture a person sends is a thumbnail under its message, and a click opens a gallery of every picture in the chat, with zoom.
Every sent attachment has a menu: Open in a tab, Open as each viewer of its kind, Download, Copy image and Copy path.

## What was built

- [`code://src/resources/sessions/pictures.ts`](../../../../src/resources/sessions/pictures.ts) - `pictureOf` and `picturesOf`: which attachments are pictures, and the chat's pictures in order.
- [`code://src/resources/sessions/picture-menu.ts`](../../../../src/resources/sessions/picture-menu.ts) - `attachmentMenu`, with the Open as rows from `files/viewers.ts`, and `pictureMenu`.
- [`code://src/resources/sessions/Thumbnail.tsx`](../../../../src/resources/sessions/Thumbnail.tsx) - the 88 px thumbnail, and `PicturesContext`, which reads each picture once for the page.
- [`code://src/resources/sessions/Gallery.tsx`](../../../../src/resources/sessions/Gallery.tsx) and `pictures.css` - the gallery over the page: counter, name, menu, close, arrows, keys, strip, and a warning for a picture that does not draw.
- [`code://src/resources/files/Zoomable.tsx`](../../../../src/resources/files/Zoomable.tsx) - the zoom and pan of the image page, shared with the gallery.
- [`code://src/ui/control/CopyButton.tsx`](../../../../src/ui/control/CopyButton.tsx) - `copyImage`, which copies a PNG.
- `Page.tsx` and `page.css` - a sent message's attachments sit under its bubble, and a message with no text has no bubble.
- `Attached.tsx` - a picture in the composer opens in the gallery.

## Verified

- `pictures.test.ts`, `picture-menu.test.ts` and `Gallery.test.ts` hold the cases. `pnpm typecheck` and `pnpm test` pass, 1297 tests, on scena 0.10.1 from npm.
- Softov checked the thumbnails, the gallery and the menus in a browser on 2026-12-05, with pictures and other files sent as attachments.

## Departures from the plan

- `Zoomable` moved out of `files/ImagePage.tsx` into a file of its own, with an `onFail` callback the gallery uses for its warning.
- The DOM tests are `.test.ts` files with `createRoot` and `act`, since ahpw's test run collects only `*.test.ts`.

## Left for later

- A PDF has no viewer yet; the brief *A PDF opens in a viewer* holds that change.
