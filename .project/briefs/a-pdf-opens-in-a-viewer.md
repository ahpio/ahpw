---
title: A PDF opens in a viewer
created: 2026-12-05
refs:
  - git://5ef07c6 - the commit of this repository the facts were checked at
  - "[code://src/resources/files/index.ts#L70-L103](../../src/resources/files/index.ts#L70-L103) - the file viewers ahpw registers: text, Markdown, image, video and audio; none for a PDF"
  - "[code://src/resources/files/media.tsx#L20-L25](../../src/resources/files/media.tsx#L20-L25) - `readFileUrl`: a host file read into a blob URL, as the image, video and audio viewers draw one"
  - "[code://src/resources/files/media.tsx#L93](../../src/resources/files/media.tsx#L93) - `MediaFrame`, the frame the media viewers share: the read, its size limit and its errors"
  - "[code://src/resources/files/viewers.ts#L29-L36](../../src/resources/files/viewers.ts#L29-L36) - `viewersOf`: a file's viewers by its extension, which the Open as rows list"
  - https://developer.mozilla.org/en-US/docs/Web/API/Navigator/pdfViewerEnabled - `navigator.pdfViewerEnabled`, checked 2026-12-05
  - https://caniuse.com/mdn-api_navigator_pdfviewerenabled - which browsers have the property, checked 2026-12-05
  - npm://pdfjs-dist@6.5.438 - Mozilla's pdf.js, Apache-2.0, 37.6 MB unpacked, checked 2026-12-05
  - https://github.com/mozilla/pdf.js - pdf.js draws a PDF on a canvas, in any browser
  - https://github.com/tomoki1207/vscode-pdfviewer - VS Code's common PDF extension, which embeds pdf.js
---

# A PDF opens in a viewer

Softov wants a PDF to open in ahpw as a document, from the Files explorer, a link or a sent attachment. Today a PDF has no viewer of its own. Softov asked for a native viewer if a good one exists, on 2026-12-05.

## What others do

- **Browsers** draw a PDF themselves when they navigate to one. Chrome, Edge and Safari have their own viewer, and Firefox has pdf.js built in.
- `navigator.pdfViewerEnabled` is `true` when the browser shows a PDF inline, and `false` when it downloads it instead, as [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/pdfViewerEnabled) says.
- `pdfViewerEnabled` is Baseline since March 2023: Chrome and Edge 94, Firefox 99, Safari 16.4, as [caniuse](https://caniuse.com/mdn-api_navigator_pdfviewerenabled) lists. MDN speaks of navigation, not of an `<iframe>` or an `<embed>`, so drawing one inside the page is not checked by it.
- **pdf.js**, Mozilla's library, draws each page on a canvas in any browser, phones too. The [`pdfjs-dist`](https://github.com/mozilla/pdf.js) package is Apache-2.0, at 6.5.438, and runs its parser in a web worker.
- **VS Code** has no PDF viewer of its own. Its common extension, [vscode-pdf](https://github.com/tomoki1207/vscode-pdfviewer), embeds pdf.js's viewer.

## What ahpw has today

- **Viewers:** ahpw registers viewers for text, Markdown, images, video and audio, each by the file's extension ([`code://src/resources/files/index.ts#L70-L103`](../../src/resources/files/index.ts#L70-L103)). No viewer names `pdf`, so a PDF has only the text viewer.
- **Reading a file to draw:** the image, video and audio viewers read a file through the host into a blob URL with its type ([`readFileUrl`](../../src/resources/files/media.tsx#L20-L25)).
- They read it inside `MediaFrame`, which also refuses a file past its size limit ([`code://src/resources/files/media.tsx#L93`](../../src/resources/files/media.tsx#L93)).
- **Open as:** a file's viewers come from its extension through `viewersOf` ([`code://src/resources/files/viewers.ts#L29-L36`](../../src/resources/files/viewers.ts#L29-L36)). A PDF viewer registered for `pdf` is the default one, and the text viewer stays in its Open as rows.
- **Security policy:** neither ahpw's page nor ahpd's routes set a `Content-Security-Policy`, so nothing stops a blob URL in an `<iframe>`.
- **ahpapp** has no PDF viewer.

## Who writes

- **ahpw branches** `composer/20261202-0142`, `sessions/20261204-a-session-reads-its-totals` and `plugins/20261203` do not touch `src/resources/files`, as `git diff main...<branch>` shows.
- **This branch** adds the attachment menu, whose Open as rows list a new viewer at once.

## The change

- A viewer for PDF files is registered for the extension `pdf`, and opens a PDF by default.
- It reads the file through `MediaFrame`, as the image viewer does, into a blob URL of type `application/pdf`.
- Where `navigator.pdfViewerEnabled` is `true`, it draws the blob URL in an `<iframe>` that fills the tab.
- The browser's own viewer then pages, zooms, searches and prints it.
- Where it is `false`, or the browser draws nothing, it says so and offers Download.
- A sent PDF opens in the viewer from its chip, as any file does.

## Open points

- Does the browser's own viewer draw inside an `<iframe>` in each browser Softov uses, phones included? MDN does not say; it needs a check in each.
- Is pdf.js the fallback where the browser has no viewer, as on a phone that downloads PDFs? It works everywhere, but it adds a large package and a worker to ahpw's build.
