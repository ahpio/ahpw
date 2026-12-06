---
title: A sent picture opens a gallery
domain: sessions
status: built
priority: medium
created: 2026-12-05
revalidated: 2026-12-05
requires: []
changes: []
creates: []
refs:
  - git://5ef07c6 - the commit of ahpw this plan was checked at, and the last that holds the brief "A sent picture shows in the chat and opens a gallery"
  - "[code://src/resources/sessions/Page.tsx#L133-L152](../../../../src/resources/sessions/Page.tsx#L133-L152) - `SentAttachments`: every sent attachment is a chip"
  - "[code://src/resources/sessions/Attached.tsx#L42](../../../../src/resources/sessions/Attached.tsx#L42) - `AttachmentPreview`, the composer's modal"
  - "[code://src/resources/sessions/attachments.ts#L121-L142](../../../../src/resources/sessions/attachments.ts#L121-L142) - `hasPreview` and `previewOf`"
  - "[code://src/resources/files/ImagePage.tsx#L17-L105](../../../../src/resources/files/ImagePage.tsx#L17-L105) - `Zoomable`, the zoom and pan the gallery shares"
  - "[code://src/resources/files/media.tsx#L31-L58](../../../../src/resources/files/media.tsx#L31-L58) - `FileUrls`, a page's reads of host files, each once"
  - "[code://src/resources/folders/actions.ts#L88-L90](../../../../src/resources/folders/actions.ts#L88-L90) - Copy path, as the file menu copies it"
  - "[code://src/resources/folders/actions.ts#L127-L131](../../../../src/resources/folders/actions.ts#L127-L131) - `downloadFile`"
  - file:///github/ahpapp/src/components/ImageViewer.tsx - ahpapp's gallery, at `softov/ahpapp@08f7ae2`
  - https://github.com/microsoft/vscode/blob/1564f100807a84771bfb1a9886fff6eeaca6b147/src/vs/workbench/contrib/chat/browser/chatImageCarouselService.ts#L93-L159 - VS Code's carousel collects a chat's pictures
---

## Goal

A picture a person sends stays a picture in the chat: a thumbnail over the message that carried it.
A click opens a gallery of every picture in the chat, at the one clicked, with zoom.
A right click on a picture offers Download, Open in a tab, Copy image and Copy path.
This follows ahpapp's gallery and VS Code's chat image carousel.

## Answers

| What | Source | Task |
| --- | --- | --- |
| A sent picture is a thumbnail over its message, in place of its chip; other attachments stay chips | Softov, 2026-11-23, in the brief | 02 |
| A picture is an attachment whose type is an image: its `contentType`, its `displayKind`, the snapshot tag, or the file's extension | (defaulted: the brief's order) | 01 |
| A sent message's attachments, thumbnails and chips, sit under its bubble, aligned with it; a message with no text has no bubble | Softov, 2026-12-05: "attachments can be out of the bot" | 02 |
| A thumbnail is 88 px, and reads its picture once for the page | (defaulted: as ahpapp) | 02 |
| A hover on a thumbnail shows its path | (defaulted: as VS Code, by the title) | 02 |
| The gallery is one flat list of the chat's pictures, in order | Softov, 2026-12-05: chose "One flat list" | 01, 03 |
| The gallery opens over the page, closed with Escape or its close | Softov, 2026-12-05: chose "Over the page" | 03 |
| The gallery has arrows, the left and right keys, a counter and a strip of thumbnails | (defaulted: as the brief) | 03 |
| The gallery zooms and pans as the image page does, with the same code | (defaulted: shared, not copied) | 03 |
| A picture the browser cannot draw shows a warning in its place and in the strip | (defaulted: as the brief) | 03 |
| A picture's menu, on the thumbnail and in the gallery: Download, Open in a tab, Copy image, Copy path | Softov, 2026-12-05: chose all four | 02, 03 |
| Every sent attachment has the menu, a chip as a thumbnail: Open in a tab, an Open as row for each other viewer its kind registers, Download, Copy image for a picture, Copy path | Softov, 2026-12-05: "only images get the menu", "menu is not considering the file kind registration" | 02 |
| An attachment the message carries has no file: its menu has no Open rows and no Copy path | (defaulted: there is no path) | 02 |
| A chip beside a thumbnail keeps its own height, at the foot of the row | Softov, 2026-12-05: "web-turn__attached need a align items" | 02 |
| Copy image copies a PNG, drawn through a canvas when the picture is another type | (defaulted: browsers copy PNG only) | 02 |
| Copy image fails with its reason where the page has no clipboard, as on plain http; an image has no fallback as text has | (defaulted: `copyText` keeps its fallback for text) | 02 |
| A picture in the composer opens the same gallery, with that one picture | (defaulted: as ahpapp) | 03 |

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - The pictures of a chat](task-01-the-pictures-of-a-chat.md) | done | - |
| [02 - A sent picture is a thumbnail](task-02-a-sent-picture-is-a-thumbnail.md) | done | 01 |
| [03 - The gallery](task-03-the-gallery.md) | done | 02 |

## Resume state

- **Done so far:** the three tasks, 2026-12-05. `AHPW_SCENA=/github/scena pnpm test` passes. Copy image goes through `copyImage` in `CopyButton.tsx`, the one file that may reach the clipboard.
- **Next action:** none. Built and shipped in ahpw's PR 176, merged on 2026-12-05; [implemented.md](implemented.md) says what exists.
- **Open questions:** none.
- **Watch out for:** `TurnView` is memoised; the page's pictures reach a thumbnail through a context, not its props.

## Final verification checklist

- [x] `AHPW_SCENA=/github/scena pnpm test` passes.
- [ ] A sent picture shows as a thumbnail, and a click opens the gallery at it.
- [ ] The gallery moves with the arrows and the keys, zooms, and closes with Escape.
- [ ] Each menu row works on a thumbnail and in the gallery.
