---
title: The palette has modes, as VS Code's - deferred
refs:
  - https://code.visualstudio.com/docs/editing/codebasics#_search-across-files - VS Code's search across files, which `%` shows in the palette
---

## Search for text with `%`

- **What waits:** `%` searches the text inside the files in scope, and shows each match under its file, with the words marked.
- **Why:** the protocol has no search of a file's text, and ahpd's `completions` matches the names of files only.
  Reading every file from the browser would be slow and would miss what lies past the walk's limits.
- **Where it goes:** the next scope, on its own branch.
  It needs the host to offer a text search first, which is a change to ahpd that Softov decides.
- **Meanwhile:** the `%` row shows in the start and in `?`, and `%` says that the host does not offer text search yet.
