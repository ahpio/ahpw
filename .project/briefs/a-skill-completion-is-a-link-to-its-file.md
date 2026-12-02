---
title: A skill completion is a link to its file
created: 2026-12-02
refs:
  - git://d452be4 - the commit of ahpw the facts were checked at
  - "[code://src/resources/sessions/host-commands.ts#L9-L34](../../src/resources/sessions/host-commands.ts#L9-L34) - `hostCommands`, which reads a `/` completion in the command shape only"
  - "[code://src/resources/sessions/host-commands.ts#L40-L52](../../src/resources/sessions/host-commands.ts#L40-L52) - `registerHostCommands`: a picked command writes its text into the box and attaches nothing"
  - "[code://src/resources/sessions/Composer.tsx#L270-L278](../../src/resources/sessions/Composer.tsx#L270-L278) - the composer asks the host for `/` completions"
  - "[code://src/resources/sessions/Composer.tsx#L249-L263](../../src/resources/sessions/Composer.tsx#L249-L263) - the `@` completions, whose attachment is attached with its token"
  - https://github.com/ahpio/ahpd/blob/d64804043/.project/plans/host/20261202-0142-a-skill-completion-is-a-link-to-its-file/plan.md - ahpd's plan that answers a skill with a file in the resource shape
  - https://github.com/ahpio/ahpd/blob/d64804043/packages/sdk/src/host/sessionmethods.ts#L1188-L1225 - ahpd's completions today, all in the command shape
  - https://github.com/microsoft/vscode/blob/9f04a0193e28/src/vs/platform/agentHost/node/agentHostSkillCompletionProvider.ts#L71-L87 - VS Code's skill completion in the resource shape
---

# A skill completion is a link to its file

ahpd will answer a skill that has a file as a link to that file, in VS Code's resource shape, as its plan `a-skill-completion-is-a-link-to-its-file` says.
ahpw's `/` list reads only the command shape today.
Softov chose on 2026-11-30 that ahpw's `host-commands.ts` changes with ahpd's plan.
ahpw reads both shapes, so its `/` list keeps every skill's name, description and hint.

## What others do

- VS Code's host answers a skill as an item with `insertText` `/name ` and a `resource` attachment ([`agentHostSkillCompletionProvider.ts`](https://github.com/microsoft/vscode/blob/9f04a0193e28/src/vs/platform/agentHost/node/agentHostSkillCompletionProvider.ts#L71-L87)).
  - The attachment is `{ type: 'resource', uri, label: '/name', displayKind: 'skill' }`.
  - Its `_meta` holds only `description` and `argumentHint`.
- VS Code's window shows a picked skill as a link that opens its file.
- ahpd keeps the command shape for a skill with no file, and for every command that is not a skill.
  It skips a `displayKind: 'skill'` resource when it builds a turn, so the agent never gets the file as an attachment.

## What ahpw has today

- `hostCommands` reads each item's `insertText`, and its label, description and hint from `attachment._meta` ([`code://src/resources/sessions/host-commands.ts#L23-L34`](../../src/resources/sessions/host-commands.ts#L23-L34)).
  - The label is `_meta.command`, or `insertText` when there is none.
  - The description is `_meta.description`, and the hint is `_meta.argumentHint`.
- With the resource shape, `_meta.command` is absent, so the label becomes `insertText` with its trailing space.
  The description and the hint keep their keys.
- A picked command writes `insert` and a space into the box, and attaches nothing ([`code://src/resources/sessions/host-commands.ts#L40-L52`](../../src/resources/sessions/host-commands.ts#L40-L52)).
  A resource item's `insertText` already ends in a space, so the box gets two.
- The `@` list, by contrast, attaches each picked item's attachment with its token ([`code://src/resources/sessions/Composer.tsx#L249-L263`](../../src/resources/sessions/Composer.tsx#L249-L263)).

## Who writes

- No branch of `origin` and no worktree of ahpw changes `host-commands.ts` or `Composer.tsx` at `d452be4`.
- ahpd's plan changes the host's answer and the turn's attachments only.
  The two changes merge together, as the plan's risks say.

## The change

- `hostCommands` reads an item whose attachment is a `resource` with `displayKind: 'skill'`.
  Its label is the attachment's `label`, and its description and hint come from the attachment's `_meta`.
- An item in the command shape reads as today.
- A picked command writes its text with one trailing space, whatever the shape.

## Open points

- Whether a picked skill also attaches its link, as VS Code's window does.
  The message would then show a link that opens the skill's file.
  ahpd skips that attachment when it builds the turn.
