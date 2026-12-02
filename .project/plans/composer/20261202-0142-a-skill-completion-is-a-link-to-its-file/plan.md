---
title: A skill completion is a link to its file
domain: composer
status: active
priority: medium
created: 2026-12-02
revalidated: 2026-12-02
refs:
  - "[code://src/resources/sessions/host-commands.ts#L26-L41](../../../../src/resources/sessions/host-commands.ts#L26-L41) - `hostCommands`, which reads a `/` answer into commands"
  - "[code://src/resources/sessions/host-commands.ts#L47-L62](../../../../src/resources/sessions/host-commands.ts#L47-L62) - `registerHostCommands`, which writes a picked command's text and attaches its link"
  - "[code://src/resources/sessions/Composer.tsx#L218-L221](../../../../src/resources/sessions/Composer.tsx#L218-L221) - the composer's `attach`, which adds a picked attachment once"
  - "[code://src/resources/sessions/Composer.tsx#L249-L263](../../../../src/resources/sessions/Composer.tsx#L249-L263) - the `@` completions, whose attachment is attached with its token; the pattern to reuse"
  - "[code://src/resources/sessions/Composer.tsx#L270-L282](../../../../src/resources/sessions/Composer.tsx#L270-L282) - the composer asks the host for `/` completions and registers them"
  - "[code://src/resources/sessions/host-commands.test.ts](../../../../src/resources/sessions/host-commands.test.ts) - the tests for `hostCommands` and `agentCommands`"
  - https://github.com/ahpio/ahpd/blob/d64804043/.project/plans/host/20261202-0142-a-skill-completion-is-a-link-to-its-file/plan.md - ahpd's plan that answers a skill with a file in the resource shape
  - https://github.com/ahpio/ahpd/pull/599 - ahpd's PR for that plan
  - https://github.com/microsoft/vscode/blob/9f04a0193e28/src/vs/platform/agentHost/node/agentHostSkillCompletionProvider.ts#L71-L87 - VS Code's skill completion in the resource shape
---

## Goal

ahpd answers a skill that has a file as a link to that file, in VS Code's resource shape.
ahpw's `/` list reads that shape beside the command shape, so every skill keeps its name, description and hint.
A picked skill writes its `insertText` into the box and attaches its link, so the message carries the file.
Every other command keeps the command shape and attaches nothing.

## Reconnaissance

The files read and the patterns to reuse are the `refs` above, each with its note.

### Searches performed

- `rg "displayKind" src` - only the composer's own resource and embedded attachments name it; no `/` completion reads it.
- `rg "replaceActiveToken" src` - the `@` pickers and `registerHostCommands` write a pick; only the `@` pickers attach.
- Read `node_modules/@softov/scena/dist/ui/menu/useChatPicker.js` - a pick runs the command with the picker's `dataContext` and host.

### Runtime path

```
completions '/' -> hostCommands -> HostCommand[] -> registerHostCommands -> a scena command
  -> pick -> replaceActiveToken('/name ') -> attach(resource) -> message attachments -> chat/turnStarted
```

### Gaps

- `hostCommands` reads only the command shape, so a resource skill loses its label and keeps a trailing space.
- A resource skill offers no attachment, so the message carries no link.
- `registerHostCommands` appends a space to every insert, which gives a resource skill two.

## Answers

| What | Source | Task |
| --- | --- | --- |
| ahpw's `host-commands.ts` changes with ahpd's plan, so the `/` list reads both shapes | Softov, 2026-11-30, in the brief | 01 |
| A picked skill also attaches its link, as VS Code's window does | Softov, 2026-12-02: "Attach the link" | 02 |

## Proposed architecture

- **Data flow** - the host's `/` answer goes through `hostCommands` into one `HostCommand` per item, with the skill's attachment kept on it.
- **Event flow** - a pick runs the registered command, writes the text with one trailing space, then attaches the command's link when it has one.
- **State flow** - the link joins the composer's `attachments` through `ComposerApi.attach`, which keeps a second pick from adding it twice.
- **Layer responsibilities** - `src/resources/sessions/host-commands.ts`: both shapes and the pick. `src/resources/sessions/Composer.tsx`: gives the registration its `attach`.
- **Source-of-truth files** - [`code://src/resources/sessions/host-commands.ts`](../../../../src/resources/sessions/host-commands.ts)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - a skill link reads as a skill in the list](task-01-a-skill-link-reads-as-a-skill.md) | done | - |
| [02 - a picked skill attaches its link](task-02-a-picked-skill-attaches-its-link.md) | done | 01 |

## Risks and tradeoffs

- ahpd's answer and this reading merge together. Before ahpd ships its PR, every item arrives in the command shape and reads as today.
- A skill's link stays in the message; ahpd skips it when it builds the turn, so the agent never receives the file.
- A host that sends no label for the skill falls back to its insert text without the trailing space; ahpd always sends `/name`.

## Resume state

- **Done so far:** tasks 01 and 02 are implemented 2026-12-02, in the worktree and not committed.
- **Next action:** none. The plan waits for Softov's review and ahpd's PR #599.
- **Open questions:** none.
- **Watch out for:** the resource `insertText` already ends in a space, so the pick must not add a second one.

## Final verification checklist

- [x] The `/` list shows a resource skill's `/name`, description and hint.
- [x] A picked skill writes `/name ` once and shows its link as an attachment.
- [x] A command in the command shape reads and picks as today.
- [x] `pnpm typecheck` and `pnpm test` pass.
- [x] `plans/index.md` updated.
