---
title: A Tags field on agents and connectors
status: done
depends: [task-02-ahpw-knows-a-host-has-tags.md]
layer: "agents, connectors"
refs:
  - "[code://src/resources/agents/form.ts#L21-L68](../../../../src/resources/agents/form.ts#L21-L68) - `AgentTop`, `agentTopSchema` and `topOf`"
  - "[code://src/resources/agents/form.ts#L208-L220](../../../../src/resources/agents/form.ts#L208-L220) - `agentWanted`, what a put sends"
  - "[code://src/resources/agents/AgentForm.tsx#L131-L139](../../../../src/resources/agents/AgentForm.tsx#L131-L139) - where the agent form builds its top schema"
  - "[code://src/resources/connectors/form.ts#L22-L51](../../../../src/resources/connectors/form.ts#L22-L51) - `TopValues` and `topSchema`"
  - "[code://src/resources/connectors/ConnectorForm.tsx#L59-L64](../../../../src/resources/connectors/ConnectorForm.tsx#L59-L64) - `heldTop`, the values the form starts from"
  - "[code://src/resources/connectors/ConnectorForm.tsx#L126-L132](../../../../src/resources/connectors/ConnectorForm.tsx#L126-L132) - `wantedWith`, what a put and a sign-in send"
---

## Objective

On a host with tags, the agent form has a Tags field after Description, and the connector form one after Owner. Each save sends the list, so a save keeps the tags. On a host without tags the forms are as today.

## Files

- `UPDATE: src/resources/agents/form.ts:21-68` - `tags` on `AgentTop`, in `agentTopSchema` after `description` when the host has tags, and in `topOf`.
- `UPDATE: src/resources/agents/form.ts:208-220` - `agentWanted` sends `tags` when the host has tags.
- `UPDATE: src/resources/agents/AgentForm.tsx:131-139` - pass `Offers.tags` and the words to `agentTopSchema` and `agentWanted`.
- `UPDATE: src/resources/connectors/form.ts:22-51` - `tags` on `TopValues`, and in `topSchema` after `owner` when the host has tags.
- `UPDATE: src/resources/connectors/ConnectorForm.tsx:59-64` - `heldTop` takes the connector's `tags`.
- `UPDATE: src/resources/connectors/ConnectorForm.tsx:126-132` - `wantedWith` sends `tags` when the host has tags.
- `UPDATE: src/i18n/en.json` - `agents/form/tags`, `agents/form/tagsHint`, `connectors/form/tags`, `connectors/form/tagsHint`.
- `UPDATE: src/i18n/pt.json` - the same keys in Portuguese.
- `UPDATE: src/i18n/es.json` - the same keys in Spanish.
- `UPDATE: src/resources/agents/form.test.ts` - cases for the schema, `topOf` and `agentWanted`.
- `UPDATE: src/resources/connectors/form.test.ts` - cases for `topSchema`.

## Steps

1. Add `tags: string[]` to `AgentTop`, and fill it in `topOf` from the record, or `[]`.
2. Give `agentTopSchema` a `tags` flag, and with it add `tags: { type: 'array', title, description, items: { type: 'string' } }` after `description`.
3. In `agentWanted`, trim each tag, and drop the empty ones and the repeats.
4. Send `tags` from `agentWanted` when the host has tags, even when the list is empty.
5. Give `startOf` an empty `tags`, so a new agent starts with none.
6. Do the same for the connector: `TopValues.tags`, `topSchema` after `owner`, `heldTop`, and `wantedWith`.
7. Read `Offers.tags` in `AgentForm.tsx` and `ConnectorForm.tsx` for the form's host, and pass it on.
8. Add the label "Tags" and the hint "Usage can be grouped by these." to the three catalogs.
9. Show a host refusal of a tag in the form's alert, as the forms show other refusals today.

## Validation

- `src/resources/agents/form.test.ts`: the schema has `tags` only with the flag, and `topOf` reads them.
- `src/resources/agents/form.test.ts`: `agentWanted` sends a trimmed list without repeats, and `[]` when all tags go.
- `src/resources/connectors/form.test.ts`: `topSchema` has `tags` after `owner` only with the flag.
- `pnpm typecheck` and `pnpm test` pass.
- By hand on Softov's daemon: tag an agent and a connector, change the description, save, and see the tags kept.
- Compare both forms with states 1 to 3 of `.scratch/mockups/tags.html`, at 1280 and 760, light and dark.

## Resume

Done on 2026-11-29.
`tagsField` and `tagsForPut` live in `connectors/form.ts`, and the agent form takes them from there.
Step 9 needed no code: each form's alert already shows a refusal of a put.
The check by hand ran on a test daemon, not on Softov's daemon, so his agents were not changed.
On it, an agent took two tags and kept them after a save of its description.
A new Anthropic connector kept its tag after a save of its title.
Both forms match states 1 to 3 of the mockup, at 1280 in light and 760 in dark.
The suite passes 1179 of 1179.
