---
title: Tags on agents, connectors and usage
domain: organization
status: active
priority: medium
created: 2026-11-22
revalidated: 2026-11-29
requires:
  - file:///github/ahpd/.project/plans/usage/20261122-0114-the-host-says-it-has-tags/plan.md
refs:
  - git://b98e14a - main when the plan was made
  - git://45938ee - main when the plan was revalidated
  - npm://@ahpd/sdk@0.16.0-rc.1 - the first sdk with `tag` in `UsageKey` and `tags` on a usage record
  - git://github.com/ahpio/ahpd@2cc11c839 - the brief `briefs/ahpw-sets-tags-and-groups-usage-by-them.md`, the last commit that holds it
  - git://github.com/ahpio/ahpd@0b3afbfd2 - ahpd #426, which keeps `tags` on agents, connectors and usage records
  - "[code://src/bridges/offers.ts#L42](../../../../src/bridges/offers.ts#L42) - `removesArtifacts`, the flag to copy for tags"
  - "[code://src/resources/agents/form.ts#L45-L68](../../../../src/resources/agents/form.ts#L45-L68) - `agentTopSchema` and `topOf`, the agent form's top fields"
  - "[code://src/bridges/agents.ts#L131-L160](../../../../src/bridges/agents.ts#L131-L160) - `AgentWanted` and `putAgent`, which send no tags"
  - "[code://src/resources/connectors/form.ts#L43](../../../../src/resources/connectors/form.ts#L43) - `topSchema`, the connector form's top fields"
  - "[code://src/bridges/connectors.ts#L160-L190](../../../../src/bridges/connectors.ts#L160-L190) - `ConnectorWanted` and `putConnector`, which send no tags"
  - "[code://src/resources/usage/state.ts#L23](../../../../src/resources/usage/state.ts#L23) - `USAGE_GROUPS`, the Group ticks"
  - "[code://src/shell/explorer/choice.ts#L76-L134](../../../../src/shell/explorer/choice.ts#L76-L134) - `Ticks` and `registerTicks`, one command per value"
  - "[code://src/resources/usage/Explorer.tsx#L52-L65](../../../../src/resources/usage/Explorer.tsx#L52-L65) - `itemsOf`, which reads the groups of each host"
  - "[code://src/resources/usage/Records.tsx#L151](../../../../src/resources/usage/Records.tsx#L151) - the Where group of a record's details"
---

## Goal

A person sets tags on an agent and on a connector in ahpw, groups usage by tag, and sees a record's tags.
ahpw shows all of this only on a host that says it has tags.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

### Searches performed

- `ls node_modules/@softov/scena/dist/ui/control node_modules/@softov/scena/dist/ui/forms` - scena has no tag input. `SchemaForm` draws an array of strings as a list with "+ add item" and a remove button.
- `rg "tags" src` - ahpw has no tags anywhere.
- `rg "UsageKey" node_modules/@ahpd/sdk` - the published 0.15.0 has `'user' | 'team' | 'project'` and no `tags` on records. 0.16.0-rc.1 has `'tag'` and `tags`.
- `pnpm add -D @ahpd/sdk@0.16.0-rc.1` on `45938ee`, 2026-11-29 - `pnpm typecheck` passes, and the suite passes 1170 of 1170, with no other change.

### Runtime path

```
initialize _meta['ahpd.tags'] -> Offers.tags -> the forms' Tags field, the "By tag" tick
agent or connector form -> SchemaForm tags -> putAgent / putConnector { tags } -> host record
x-ahpd/usage/groups by=tag -> itemsOf -> the usage explorer rows
usage record tags -> Records.tsx Where -> the record's details
```

### Gaps

- `putAgent` and `putConnector` send no `tags`, and the host writes a record with none, so a save in ahpw clears them.
- `Offers` has no sign that a host has tags.
- `USAGE_GROUPS` has no `tag`, and `Ticks` cannot hide one value.

## Answers

| What | Source | Task |
| --- | --- | --- |
| A mockup first, then build | Softov, 2026-11-21: "yes, mockup the tags field" | 01 |
| ahpw has tags on agents, connectors and usage; ahpc is not needed | Softov, 2026-11-21: "ahpw need tag onto agent, connector and on usage" | 01 |
| The mockup as drawn | Softov, 2026-11-21, chose "Approve as drawn" | 03, 04 |
| ahpw moves to `@ahpd/sdk` 0.16.0-rc.1 and takes `UsageKey` and the usage record from it. This replaces "Local types in ahpw" of 2026-11-21 | Softov, 2026-11-29, chose "Move ahpw to 0.16.0-rc.1" | 02 |
| The peer range becomes `>=0.15.0 <0.17.0-0` | (defaulted: ahpw still serves a 0.15.0 host, and the tag parts show only where the host has tags) | 02 |
| The tag parts show only on a host that says it has tags | Softov, 2026-11-21, chose "Show By tag only where served" | 02, 03, 04 |
| The sign is `'ahpd.tags'`, an object in the root `_meta` of `initialize` | Softov, 2026-11-21, chose "Use {}" | 02 |
| No tag suggestions now; ahpw never builds a tag list from other lists | Softov, 2026-11-21: "is worst than wrong" | 03 |
| "By tag" shows when one shown host has tags; a host without them gets one row saying so, and no request | Softov, 2026-11-22, chose "A row saying it has no tags" | 04 |
| The untagged usage is the host's row with no tag, named "None" as a missing team is | Softov, 2026-11-22, chose "The host sends a no-tag row" | 04 |
| A tag row opens no page, as a row summed by two keys does | (defaulted: [code://src/resources/usage/Explorer.tsx#L56](../../../../src/resources/usage/Explorer.tsx#L56), only a one-key row has a pool) | 04 |
| The words in English, Portuguese and Spanish | (defaulted: every catalog key is in the three) | 03, 04 |

## Proposed architecture

- **Data flow** - the forms read `tags` from the record and send them on every put. Usage reads `by=tag` from the host, and a record's `tags` from the record.
- **State flow** - `Offers.tags` is `true` when `_meta['ahpd.tags']` is an object. Each tag part reads it for its host.
- **Layer responsibilities**
  - bridges: the flag, the sdk move, the `tags` on ahpw's own rows, and the puts.
  - agents and connectors: the Tags field.
  - usage: the tick, the rows and the details.
  - shell/explorer: a `when` for one tick.
- **Source-of-truth files** - [`code://src/bridges/offers.ts`](../../../../src/bridges/offers.ts), [`code://src/bridges/usage.ts`](../../../../src/bridges/usage.ts)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - A mockup of tags](task-01-a-mockup-of-tags.md) | done | - |
| [02 - ahpw knows a host has tags](task-02-ahpw-knows-a-host-has-tags.md) | done | 01 |
| [03 - A Tags field on agents and connectors](task-03-a-tags-field-on-agents-and-connectors.md) | done | 02 |
| [04 - Usage by tag](task-04-usage-by-tag.md) | done | 02 |

## Risks and tradeoffs

- ahpw builds against a release candidate of the sdk. A later rc or 0.16.0 can change a type that ahpw reads, so the move to 0.16.0 gets its own typecheck and suite run.
- A record with two tags counts under both, so the tag rows can sum to more than the total. The mockup says so, and the host answers so.
- No ahpw pull request is open on 2026-11-29, so no open branch touches these files.

## Resume state

- **Done so far:** task 01, the mockup, approved on 2026-11-21. Tasks 02, 03 and 04 on 2026-11-29. [implemented.md](implemented.md) says what was built.
- **Next action:** Softov reviews tags in ahpw and says built. The ahpd plan is built on ahpd main, with its `implemented.md`, and waits for review.
- **Open questions:** none.
- **Watch out for:** a put that leaves `tags` out clears them on the host.
  So the forms send the list even when it is empty.

## Final verification checklist

- [x] On a host with tags, an agent and a connector save their tags, and a save of another field keeps them.
- [x] "By tag" lists one row per tag and a "None" row, with the right totals.
- [ ] On a host without tags, no Tags field shows, and "By tag" gives that host one row saying it has no tags. The tests show it; no 0.15.0 host was at hand to show it by hand.
- [x] A record's details show its tags under Where.
- [x] Every screen matches `.scratch/mockups/tags.html`, at 1280 and 760, light and dark.
