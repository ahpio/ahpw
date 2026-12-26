---
title: A session's subagents are a view of their own
domain: sessions
status: planned
priority: medium
created: 2026-12-26
revalidated: 2026-12-26
requires: []
changes: []
creates: []
refs:
  - git://4d08961 - the commit of this repository this plan was checked at
  - "[../../../briefs/a-sessions-subagents-are-a-view-of-their-own.md](../../../briefs/a-sessions-subagents-are-a-view-of-their-own.md) - the brief, with Softov's four asks"
  - "[code://src/resources/sessions/header.ts#L38-L82](../../../../src/resources/sessions/header.ts#L38-L82) - `subagentsOf`, which the view and the menu both read"
  - "[code://src/resources/sessions/SessionHeader.tsx#L115-L120](../../../../src/resources/sessions/SessionHeader.tsx#L115-L120) - `subagentMenu`, which gains its first item"
  - "[code://src/resources/sessions/index.ts#L382-L393](../../../../src/resources/sessions/index.ts#L382-L393) - `registerSessionTooling`, the four tabs the fifth copies"
  - "[code://src/resources/sessions/SkillsView.tsx](../../../../src/resources/sessions/SkillsView.tsx) - the shape of a view beside the session"
  - "[code://src/resources/sessions/Card.tsx#L56-L78](../../../../src/resources/sessions/Card.tsx#L56-L78) - the card's facts, which a count joins"
  - "[code://src/resources/sessions/focus.ts#L5](../../../../src/resources/sessions/focus.ts#L5) - `sessionKey`, which names no chat"
---

## Goal

A session's subagents are read in a view of their own, as its tools and its skills are.
The view says what each one is doing and how long it has run, and a click opens it.
The card under the pointer says how many of a session's subagents still run.
A subagent opens beside its parent, so the work of the two is compared side by side.

## Reconnaissance

The files read and the patterns to reuse are the `refs` above, each with its note.

### Searches performed

- `rg "subagent" src/` - `header.ts` holds the model, `SessionHeader.tsx` the menu, `Page.tsx` the open.
- `rg "mountRight" src/resources/sessions/index.ts` - the five tabs beside a session, each four lines.
- `rg "sessionKey" src/` - the mount key of a session page, which names a host and a session only.

### Runtime path

```
chat turns + chat catalogue -> subagentsOf -> the diamond button and its menu -> openSubagent -> the chat the page shows
```

### Gaps

- A view of the subagents: there is none, only the menu of the diamond button.
- A subagent's duration and its step now: both are in its chat, which nothing opens until a person does.
- A second page of one session: `sessionKey` names no chat, so two pages would show one chat.

## Answers

| What | Source | Task |
| --- | --- | --- |
| The subagents are a tab beside the session, as the tools and the skills are | Softov, 2026-12-26 | 01 |
| The diamond menu opens the view from its first item | Softov, 2026-12-26 | 02 |
| A row's state is a dot in the tone of the sessions list, in place of a word | Softov, 2026-12-26 | 02 |
| The card counts the running subagents from the summary's own catalogue | Softov, 2026-12-26 | 03 |
| A subagent opens beside its parent, in the other place | Softov, 2026-12-26 | 04 |
| A row reads its chat only once it is opened, so a session opens one channel at a time | (defaulted: a subscription a subagent is a request a subagent) | 01 |

## Proposed architecture

- **Data flow** - `subagentsOf` is the one source of the rows, as it is for the button today.
- **State flow** - a row that is opened subscribes to its chat; a closed one shows what the catalogue says.
- **Layer responsibilities** - `header.ts`: who the subagents are · `SubagentsView.tsx`: how they read · `index.ts`: the tab · `Card.tsx`: the count.
- **Source-of-truth files** - [`code://src/resources/sessions/header.ts`](../../../../src/resources/sessions/header.ts)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - the subagents are a view beside the session](task-01-the-subagents-are-a-view-beside-the-session.md) | todo | - |
| [02 - the diamond menu opens the view](task-02-the-diamond-menu-opens-the-view.md) | todo | 01 |
| [03 - the card counts the running subagents](task-03-the-card-counts-the-running-subagents.md) | todo | - |
| [04 - a subagent opens beside its parent](task-04-a-subagent-opens-beside-its-parent.md) | todo | 01 |

## Risks and tradeoffs

- A view that opens every subagent's chat is a request a subagent. Only an opened row reads its chat.
- The card's count and the header's can differ, since the header also counts the calls of the loaded turns. The card says what the catalogue says.
- Keying a page by its chat touches every way a session opens. Task 04 is its own change, after the other three.

## Resume state

- **Done so far:** nothing. The plan was written on 2026-12-26 from the brief and Softov's four asks.
- **Next action:** [task-01-the-subagents-are-a-view-beside-the-session.md](task-01-the-subagents-are-a-view-beside-the-session.md).
- **Open questions:**
  1. Whether the view nests a subagent's own subagents - proposed: only under an opened row, from its chat.
  2. Whether task 04 opens a page of its own - proposed: the same page, keyed by host, session and chat.
- **Watch out for:** `subagentsOf` takes the loaded turns, so a view must not ask for turns the page has not read.

## Final verification checklist

- [ ] The tab lists every subagent the diamond button counts.
- [ ] An opened row says what its subagent is doing and how long it has run.
- [ ] The diamond menu opens the view from its first item, and each row shows its state as a dot.
- [ ] A row's card says how many subagents run, and rests on no new request.
- [ ] A subagent opens beside its parent, and the parent keeps its own chat.
- [ ] `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- [ ] `plans/index.md` updated.
