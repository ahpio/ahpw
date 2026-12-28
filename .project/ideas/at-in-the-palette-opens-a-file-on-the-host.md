---
title: At in the palette opens a file on the host
created: 2026-12-28
refs:
  - "[code://src/shell/CommandPalette.tsx](../../src/shell/CommandPalette.tsx) - the palette"
  - "[code://src/resources/sessions/folder-mentions.ts](../../src/resources/sessions/folder-mentions.ts) - `folderMentions`, which walks the host's folders with `resourceList`"
  - "[code://.project/briefs/at-walks-the-hosts-folders.md](../briefs/at-walks-the-hosts-folders.md) - the same walk for a session's composer"
---

Typing `@` in the palette searches the host's files, and picking one opens it in an editor tab.
A path pasted after it, such as `@/home/me/notes.md`, opens that file straight away.
A folder path walks into the folder, as `@` does in a session's composer.
Softov asked for it on 2026-12-28, for later work.

Open points:
- What a search without a path covers: the open folders, the host's roots, or a session's folders.
- Whether the search uses the host's ripgrep `completions` or walks with `resourceList`.
