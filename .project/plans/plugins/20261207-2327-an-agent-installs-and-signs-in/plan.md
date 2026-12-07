---
title: An agent installs and signs in from its page
domain: plugins
status: active
priority: high
created: 2026-12-07
revalidated: 2026-12-07
requires:
  - plans/plugins/20261112-0221-a-record-draws-the-operations-it-offers/plan.md
refs:
  - git://d018bea - the commit of ahpw this plan was read at
  - git://5ec92ea8f - the commit of ahpd whose wire this plan reads
  - file:///github/ahpd/.project/plans/acp/20261207-0752-an-install-shows-its-progress-and-terminal/deferred.md - the install rows ahpd left to ahpw
  - file:///github/ahpd/.project/plans/acp/20261207-1713-an-agent-signs-in-with-a-link/deferred.md - the sign-in rows ahpd left to ahpw
  - file:///github/ahpd/packages/sdk/src/agents/channel.ts - `installOne`, `loginOne`, `loginCodeOne` and `operationsOf`: the frames, the answers, the row's `operation` and the `loginCode` input
  - file:///github/ahpd/packages/sdk/test/agents-login.test.ts - the login answer and frame shapes, and who hears the frames
  - file:///github/ahpd/packages/sdk/test/agents-missing-program.test.ts - the install answer and frame shapes
  - "[code://src/resources/operations/run.ts](../../../../src/resources/operations/run.ts) - `runOperation`, `running` and `operationItems`, which every button and menu row runs through"
  - "[code://src/resources/operations/Buttons.tsx](../../../../src/resources/operations/Buttons.tsx) - `OperationButtons` and `DangerOperations`, which today put every operation with a `confirmation` in the danger zone"
  - "[code://src/bridges/operations.ts#L43-L51](../../../../src/bridges/operations.ts#L43-L51) - `rowOperations`, where a row's running call becomes the operation's `running` status"
  - "[code://src/bridges/own-grants.ts](../../../../src/bridges/own-grants.ts) - `runnableBy`, the grants check every button already passes"
  - "[code://src/resources/agents/Page.tsx#L140](../../../../src/resources/agents/Page.tsx#L140) - the `agents/page/standby/*` alert an unavailable agent shows"
  - "[code://src/resources/agents/Explorer.tsx#L112](../../../../src/resources/agents/Explorer.tsx#L112) - the agent row's menu, which puts every operation in its last group"
  - "[code://src/bridges/data.ts#L852](../../../../src/bridges/data.ts#L852) - the transport chain, where a wrapper reads frames on the way in"
  - "[code://src/bridges/server-info.ts](../../../../src/bridges/server-info.ts) - `readingServerInfo`, the wrapper pattern the progress reader copies"
  - "[code://src/shell/notify/types.ts](../../../../src/shell/notify/types.ts) - `Notifications.publish`, `update` and `dismiss`, and actions that run a command"
  - "[code://src/resources/terminals/index.ts](../../../../src/resources/terminals/index.ts) - `ahp.openTerminal`, which a notification and the sign-in run"
  - "[code://src/resources/log/wire.ts#L177](../../../../src/resources/log/wire.ts#L177) - `masked`, where the page's wire log hides a credential"
  - "[code://src/resources/connectors/SignInStep.tsx](../../../../src/resources/connectors/SignInStep.tsx) - the connector sign-in: a button, then a pasted code that lives only in the component"
  - https://github.com/microsoft/vscode/blob/9f04a0193e28/src/vs/workbench/contrib/chat/browser/agentSessions/agentHost/agentHostDownloadProgress.ts#L63-L127 - VS Code draws `root/progress` as one notification per token, closed by the frame with `total`
---

## Goal

A person installs an agent's program and signs the agent in from the agent's page, on a computer or a phone. Today ahpw puts Install and Log in in the Settings tab's danger zone, beside Remove, and draws nothing while either runs. After this plan, Install and Log in are the first buttons a person sees on an agent that offers them. An install or a sign-in shows one notification that names what it is doing and can open its terminal. A sign-in shows "Open sign-in page", which opens the provider's page in a new tab, and a field for the code that page shows.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note. The facts were checked at ahpw `d018bea` and ahpd `5ec92ea8f`.

### Searches performed

- `rg "root/progress|progressToken" src` - nothing; ahpw draws no progress today.
- `rg "root/progress" node_modules/@microsoft/agent-host-protocol/dist/client/client.js` - the protocol client drops a `root/progress` notification, so only the transport sees it.
- `rg "confirmation" src/resources/operations` - `OperationButtons` leaves every operation with a `confirmation` to `DangerOperations`, and `operationItems` puts it in the menu's red group.
- `rg "status === 'running'" src` - `running` reads the operation's own status, which ahpd's agents channel always lists as `idle`.
- `rg "masked|HIDDEN" src/resources/log` - the wire log hides `authenticate` tokens and connector codes, and logs every `x-ahpd/invokeOperation` input as sent.
- `rg "openSite|window.open" src` - the connector sign-in opens its page through `openSite`, which asks about a site the browser does not trust.

### Runtime path

```
Install or Log in (button, the host's confirmation) -> runOperation -> x-ahpd/invokeOperation
  -> root/progress frames -> readingProgress (transport) -> onProgress -> one notification per token
  -> the login's link and terminal (frame _meta or the answer) -> the sign-in panel on the agent's page
  -> the code field -> invokeOperation loginCode { code } -> field cleared -> last frame closes the notification
```

### Gaps

- No reader of `root/progress`: the protocol client drops it.
- The row's `operation: { id, status: 'running' }` is not read, so a running Install stays pressable.
- Install and Log in sit in the danger zone of the Settings tab.
- Nothing draws a link to open or a field for a code.
- The wire log would keep a code sent through `x-ahpd/invokeOperation`.

## Answers

| What | Source | Task |
| --- | --- | --- |
| The page shows "Open sign-in page", which opens the link in the person's own browser, in a new tab, never fetched by the host or ahpw; and a field to paste the code or the page's URL, sent with `loginCode`; the terminal stays reachable to read what went wrong | Softov, 2026-12-07: "Link button + code field" | 03 |
| Install and Log in are main actions where a person sees them first: on the notice an `unavailable` agent shows and wherever the agent's state is shown, still asking the host's confirmation before running; Remove stays in the danger zone | Softov, 2026-12-07, on Install: he could not find the Install button; "Make Install and Log in main actions where a person sees them first" | 02 |
| ahpw draws one notification per progress token, titled from `_meta["x-ahpd.title"]` or `message`, showing the latest `message`, closed on the last frame; a notification that names a terminal offers to open it | Softov, 2026-12-07: "root/progress" | 01 |
| The code field is a password input, cleared after the answer, never put in state that persists, logs, URLs, telemetry or the DOM after sending | Softov, 2026-12-07 | 03 |
| A link is opened only if it is `https:`, with `noopener,noreferrer` | Softov, 2026-12-07 | 03 |
| Buttons show only to a person whose grants allow the operation (`runnableBy`), and a refusal from the host is shown in words | Softov, 2026-12-07 | 02, 03 |
| On a page, Install and Log in show once: on the standby notice when the page shows one, else in the head beside the state | (defaulted: two Install buttons on one screen read as two different things) | 02 |
| In the agents list, Install and Log in are the first rows of an agent's menu, out of the red group | (defaulted: the list shows the agent's state too, and the red group says "destructive") | 02 |
| An unavailable agent that offers Install says its program is not found on the host, in place of "the engine isn't loaded" | (defaulted: ahpd's `install` is offered only while the program is missing, so the engine text is wrong there) | 02 |
| A row's `operation: { id, status: 'running' }` makes that operation `running` wherever ahpw draws it, so its button and menu row are off | (defaulted: ahpd's deferred row; the same shape a list's row carries) | 02 |
| "Closed on the last frame" ends the notification's wait: it shows the last message, keeps its terminal button, and goes by itself after the slow time, as a failure does | (defaulted: a sign-in's end reaches the person only through its last frame) | 01 |
| A failed install's answer marks its notification as failed, with the answer's `output` folded under it; a done one marks it done | (defaulted: ahpd's deferred row "shows the answer's output for a failed install") | 01, 02 |
| The link opens through `openSite` with `noopener,noreferrer`, which asks about a site the browser does not trust yet, as every page outside ahpw opens | [code://src/shell/sites/one-opener.test.ts](../../../../src/shell/sites/one-opener.test.ts): no file but `open.ts` calls `window.open` | 03 |
| The code field is an uncontrolled input that only the send reads, with no value attribute, autocomplete or spell check | (defaulted: React writes a controlled input's value into the DOM attribute) | 03 |
| The wire log replaces the `input` of an `x-ahpd/invokeOperation` of `loginCode`, and `code` in `x-ahpd/agents/loginCode`, with the mask it uses for a token | (defaulted: ahpd's `--wire` capture does the same) | 03 |
| The sign-in panel shows under the page's head while the agent signs in, and after a failed sign-in while the host lists its terminal | (defaulted: the standby notice's place, seen first on a phone) | 03 |

## Proposed architecture

- **Data flow** - the transport hands each `root/progress` frame to `onProgress` listeners. The notification drawer and the agents' sign-in state listen. A `login` answer and a frame both fill the sign-in state with the link and the terminal. The code goes from the input to `invokeOperation` and nowhere else.
- **Event flow** - a frame publishes or updates its token's notification; the last frame ends it. A row's `operation` turns its button off. The answer of `loginCode` clears the field.
- **State flow** - the notifications keep their own entries. The sign-in state is in memory, by host and agent id: the link, the terminal and the token. The code lives only in the input element until the send reads it.
- **Layer responsibilities** - the layers split the work this way:
  - bridges: the progress reader, the row's running operation.
  - shell notify: one notification per token.
  - resources operations: the answer back from `runOperation`.
  - resources agents: the main actions, the sign-in panel, the code send.
  - resources log: the mask on a code.
- **Source-of-truth files** - `src/bridges/progress.ts` and `src/resources/agents/sign-in.ts`, which tasks 01 and 03 create.

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - a-progress-frame-is-a-notification](task-01-a-progress-frame-is-a-notification.md) | done | - |
| [02 - install-and-log-in-are-main-actions](task-02-install-and-log-in-are-main-actions.md) | done | 01 |
| [03 - the-page-signs-in-with-a-link-and-code](task-03-the-page-signs-in-with-a-link-and-code.md) | done | 01, 02 |
| [04 - the-docs-say-it](task-04-the-docs-say-it.md) | done | 01, 02, 03 |

## Risks and tradeoffs

- A person who leaves the page loses the code field but not the sign-in. The notification still opens the terminal, and Log in starts a new one.
- A host older than ahpd 0.17 sends no frames and offers neither operation, so nothing changes there.
- The code is held by the input element until the send reads it, as any password field is. A browser extension that reads the page can read it while it is typed.

## Resume state

- **Done so far:** tasks 01 to 04, 2026-12-07.
- **Next action:** Softov's review of the branch on a host with ahpd 0.17; then `implemented.md` and `status: built` by whoever closes the plan.
- **Open questions:** none.
- **Watch out for:** the code never goes in React state, the store, a log or an error. `runOperation` asks the `confirmation` of `install` and `login`.

## Final verification checklist

- [x] `pnpm typecheck` passes.
- [x] `pnpm test` passes.
- [x] `pnpm build` passes.
- [x] Each security case has a test.
- [x] `scripts/lint-prose.mjs` passes on this plan's folder, or each finding is kept on purpose.
- [ ] Install and Log in checked by hand on ahpd 0.17, on a computer and a phone.
