---
title: A new file is edited before it is saved
created: 2026-12-28
refs:
  - "[code://src/app.css#L54](../../src/app.css#L54) - `.tab-bar__strip`, the strip of the editor's tabs"
  - "[code://src/bridges/data.ts#L455-L465](../../src/bridges/data.ts#L455-L465) - `resourceWrite` with `createOnly`, which a first save can use"
---

A new file opens in a tab with no name and no place on the host, as VS Code's *Untitled* does.
A double click on the empty part of the tab strip opens one, and so does a *New File* command in the palette.
The person types in it before anything is written on the host.
The first save asks for a folder on the host and a name, then writes the file there.
After that the tab is the saved file, and later saves write it in place.
Softov asked for it on 2026-12-28, for later work.

Open points:
- Whether the unsaved text survives a reload of the page, as VS Code's hot exit keeps it.
- What closing an unsaved tab asks.
