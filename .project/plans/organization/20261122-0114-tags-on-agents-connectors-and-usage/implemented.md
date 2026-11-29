---
title: Tags on agents, connectors and usage - implemented
date: 2026-11-29
refs:
  - git://f105aee - main task 04 was built on
  - "[code://src/bridges/offers.ts](../../../../src/bridges/offers.ts) - `Offers.tags`, from `_meta['ahpd.tags']`"
  - "[code://src/resources/connectors/form.ts](../../../../src/resources/connectors/form.ts) - `tagsField` and `tagsForPut`"
  - "[code://src/resources/usage/Explorer.tsx](../../../../src/resources/usage/Explorer.tsx) - `itemsOf`, the rows by tag and the row of a host without tags"
---

A person sets tags on an agent and on a connector, groups usage by tag, and sees a record's tags.
ahpw shows all of this only on a host that says it has tags.

## What was built

- Task 02, #158: `Offers.tags`, `@ahpd/sdk` 0.16.0-rc.1, and `tags` on agent and connector rows and puts. #159 then moved the sdk to 0.16.0-rc.2.
- Task 03, #160: a Tags list on the agent form after Description, and on the connector form after Owner. Every save sends the whole list.
- Task 04: "By tag" in the usage Group menu while a shown host keeps tags.
  It lists a row per tag and a "None" row, and one row for a host without tags.
  A record's details show its tags under Where.

## Verified

- On a test daemon from ahpd main, an agent and a connector kept their tags after a save of another field.
- On the same daemon, three seeded records gave the rows of states 4 and 5 of the mockup, and the details of state 6.
- Each screen was compared with the mockup at 1280 in light and 760 in dark.
- `pnpm typecheck` passes, and the suite passes 1185 of 1185.

## Departures from the plan

- The puts send `tags` in task 02, since each put lists its params one by one.
- The chips of a record's Pools also have a gap now, as the Tags chips do.
- The checks by hand ran on a test daemon, not on Softov's daemon.

## Left for later

- A look by hand at a host without tags, which needs a 0.15.0 host.
