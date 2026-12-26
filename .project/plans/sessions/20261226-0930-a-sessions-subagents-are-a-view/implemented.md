---
title: A session's subagents are a view of their own
status: implemented
implemented: 2026-12-26
pr: 238
---

# What was built

Tasks 01, 02 and 03: the Subagents tab, the menu that opens it, and the count on a session's card.

| File | What it holds |
| --- | --- |
| `src/resources/sessions/SubagentsView.tsx` | The view: the head, a row a subagent, and what an opened row reads from its chat |
| `src/resources/sessions/subagents.ts` | The rows, each with the facts the session's catalogue carries |
| `src/resources/sessions/header.ts` | `Subagent.state`, and `subagentCount` for a card that asks nothing |
| `src/resources/sessions/status.ts` | `ACTIVITY_COLOR`, the named colour of each tone a menu row takes |
| `src/resources/sessions/SessionHeader.tsx` | The menu's first item, and a dot a row in its state's colour |
| `src/resources/sessions/Card.tsx` | The subagents fact, after the changes |

# What changed from the plan

- The view has no CSS of its own. It is `.web-tooling` and `.web-tooling__more`, the classes the other four views share, so nothing new is styled.
- The row's body opens the detail and a button at its end shows the chat, where task 01 gave the title both jobs. One click, one outcome.
- `subagentRows` is its own module, so the rows are tested without a DOM; `subagents.test.ts` covers it, the count and the changed lines.
- `subagentChats` and `chatRunning` now take a `CatalogChat`, what both catalogues carry, since `SessionSummary.chats` sends no status where `SessionState.chats` does.
- The card's count is tested in `subagents.test.ts`, not in a `card.test.ts` of its own, since it is a function of the catalogue alone.
- `sessions/header/subagentRunning` is gone from the three locales: the dot says what the word did.

# What is still open

- Task 04, a subagent beside its parent, is still `todo`; it keys a session page by its chat.
- An opened row does not nest its subagent's own subagents yet.
- The view does not search, since a session's subagents are few; the other four views do.
