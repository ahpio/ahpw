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

Softov answered on 2026-12-28:
- A search without a path covers the focused session's folder at first.
- It uses the host's ripgrep `completions` where the host has it, and needs a fallback where it does not.

Suggested, since Softov asked for a suggestion:
- With no session focused, the search covers the folder open in the explorer.
  With neither, the palette asks for a path.
- The fallback walks folders with `resourceList`, breadth first, and stops at a few levels and a few hundred entries.
  It skips folders such as `node_modules` and `.git`.
