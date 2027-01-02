---
title: A collection's page could summarise each list in one line
created: 2027-01-01
refs:
  - "[code://src/resources/lists/ValueTree.tsx](../../src/resources/lists/ValueTree.tsx) - the tree that shows a collection's lists today"
  - "[code://src/resources/lists/Page.tsx](../../src/resources/lists/Page.tsx) - the record page that draws it"
---

A collection's page shows its lists as a tree, one folded line for each list, named by its title.
A line could say more without opening: the list's name on the host, how many fields its kinds hold, its operations and its filters.
For example: `Tasks · col-todos-tasks · 6 fields · 3 operations · filters: done, priority`.

The summary is a view over the definition the page already holds, so ahpd adds nothing.
It would sit as the tree's line for an item whose object has `kinds`.
The generic tree stays for every other record.
