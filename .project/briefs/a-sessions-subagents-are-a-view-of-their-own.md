---
title: A session's subagents are a view of their own
created: 2026-12-26
refs:
  - git://4d08961 - the commit of this repository the facts were checked at
  - "[code://src/resources/sessions/header.ts#L38-L82](../../src/resources/sessions/header.ts#L38-L82) - `Subagent` and `subagentsOf`, which already name every subagent and say which runs"
  - "[code://src/resources/sessions/header.ts#L14-L23](../../src/resources/sessions/header.ts#L14-L23) - `subagentChats` and `chatRunning`, which read a chat catalogue alone"
  - "[code://src/resources/sessions/SessionHeader.tsx#L115-L120](../../src/resources/sessions/SessionHeader.tsx#L115-L120) - `subagentMenu`, the list the diamond button opens"
  - "[code://src/resources/sessions/SessionHeader.tsx#L176-L180](../../src/resources/sessions/SessionHeader.tsx#L176-L180) - the diamond button, which counts the running ones"
  - "[code://src/resources/sessions/Page.tsx#L467-L474](../../src/resources/sessions/Page.tsx#L467-L474) - `openSubagent`, which swaps the chat in place or opens another session"
  - "[code://src/resources/sessions/index.ts#L322-L356](../../src/resources/sessions/index.ts#L322-L356) - `ahp.openSession`, one page a session, whose chat comes from the store"
  - "[code://src/resources/sessions/focus.ts#L5](../../src/resources/sessions/focus.ts#L5) - `sessionKey`, the mount key of a session page, which names no chat"
  - "[code://src/resources/sessions/index.ts#L382-L393](../../src/resources/sessions/index.ts#L382-L393) - `registerSessionTooling`, the four tabs a new one copies"
  - "[code://src/resources/sessions/SkillsView.tsx](../../src/resources/sessions/SkillsView.tsx) - the shape of a view beside the session, head and all"
  - "[code://src/resources/sessions/active.ts#L17-L24](../../src/resources/sessions/active.ts#L17-L24) - `useActiveSession`, which gives a view the focused session and its chats"
  - "[code://src/resources/sessions/Card.tsx#L38-L56](../../src/resources/sessions/Card.tsx#L38-L56) - the row's card, which reads the summary alone and asks the host nothing"
  - "[code://src/resources/sessions/status.ts#L25](../../src/resources/sessions/status.ts#L25) - `activityOf`, the status of a chat as a word this app draws"
  - https://code.visualstudio.com/docs/copilot/chat/chat-sessions - the Agent activity view, which lists a run's agents as a tree, checked 2026-12-26
---

# A session's subagents are a view of their own

Softov asked four things of the subagents, with screenshots of VS Code's Agent activity beside them.

1. A subagent view as a tab, as the tools, the MCP servers, the plugins and the skills each have one.
2. A first item in the diamond menu, Open agent activity, with each row's state in its colour.
3. A subagent that opens beside its parent, so the two are read together.
4. The count of running subagents on the card a row shows under the pointer, with no new request.

## What ahpw has today

`subagentsOf` already answers most of the first.
It reads the loaded turns, the turn in flight, the session's chats and its background work.
It returns one row a chat, each with the chat, a title and whether it runs.
The diamond button counts them, and its menu opens one.

A subagent is a chat of the session, or a chat of another session the call linked.
`subagentChats` finds the first kind in a chat catalogue, by the origin a host writes.
`chatRunning` says whether one is at work, from the status the catalogue carries.
Neither asks the host anything, since the catalogue is part of what the list already holds.

What is missing for a view of VS Code's shape is the detail under each row.
A subagent's own duration, its step now, and its own subagents are in its chat, not in the catalogue.
A chat is read by opening its channel, which is one subscription a subagent.

## The four, and what each costs

**The view.** `mountRight` with a component is four lines beside the other four tabs.
The rows come from `subagentsOf`, the state from `activityOf` on each chat's status.
A row that is opened subscribes to its chat and shows its steps, so a session with twenty subagents opens one channel, not twenty.

**The menu.** The first item runs `ahp.view.session:subagents`, and the rest keep their place.
A row's state becomes a dot in the tone the sessions list uses, in place of the word `running`.

**The hover card.** The card is built from the summary alone, which carries `chats`.
`subagentChats` and `chatRunning` over that catalogue give the count with no new request.
The number can differ from the header's, which also counts the calls of the loaded turns.
The card says what the catalogue says, which is what the list knows.

**Beside its parent.** This one is not a view, it is how a session page is keyed.
`sessionKey` names a host and a session, so a session has one page.
The chat that page shows is a store key of the session, which both pages would read.
For two chats of one session side by side, a mount must name its chat, and the page must prefer the mount's over the store's.

## Open points

- Whether the view lists the subagents of a subagent, which needs each open chat read.
- Whether a subagent beside its parent is a page of its own or the same page keyed by chat.
- What the view shows for a subagent whose chat the host keeps hidden.

## Who writes

Softov asked for the four on 2026-12-26, with VS Code's Agent activity as the picture.
