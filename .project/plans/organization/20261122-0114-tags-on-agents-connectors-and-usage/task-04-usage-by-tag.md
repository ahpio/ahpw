---
title: Usage by tag
status: done
depends: [task-02-ahpw-knows-a-host-has-tags.md]
layer: "usage, shell/explorer"
refs:
  - "[code://src/resources/usage/state.ts#L23](../../../../src/resources/usage/state.ts#L23) - `USAGE_GROUPS`"
  - "[code://src/resources/usage/index.ts#L36](../../../../src/resources/usage/index.ts#L36) - where the Group ticks are registered"
  - "[code://src/shell/explorer/choice.ts#L76-L134](../../../../src/shell/explorer/choice.ts#L76-L134) - `Ticks` and `registerTicks`"
  - "[code://src/resources/usage/Explorer.tsx#L52-L65](../../../../src/resources/usage/Explorer.tsx#L52-L65) - `itemsOf`, one host's rows"
  - "[code://src/resources/usage/Explorer.tsx#L94-L106](../../../../src/resources/usage/Explorer.tsx#L94-L106) - the read of each shown host"
  - "[code://src/resources/usage/words.ts#L46-L48](../../../../src/resources/usage/words.ts#L46-L48) - `kindWord`, the group's label"
  - "[code://src/resources/usage/Records.tsx#L151](../../../../src/resources/usage/Records.tsx#L151) - the Where group of a record's details"
---

## Objective

The usage Group menu has "By tag" when one shown host has tags. The list then has a row for each tag and a "None" row, and a host without tags has one row that says so. A record's details show its tags under Where.

## Files

- `UPDATE: src/resources/usage/state.ts:23` - `'tag'` last in `USAGE_GROUPS`.
- `UPDATE: src/shell/explorer/choice.ts:76-134` - an optional `when` on `Ticks`, for one value, given to that value's command.
- `UPDATE: src/resources/usage/index.ts:36` - "By tag" shows when one shown host has `Offers.tags`.
- `UPDATE: src/resources/usage/Explorer.tsx:52-65` - a host without tags, asked by `tag`, gives one row and sends no request.
- `UPDATE: src/resources/usage/words.ts:46-48` - `kindWord` knows `tag`.
- `UPDATE: src/resources/usage/Records.tsx:151` - Tags under Where, after Pools, as chips.
- `UPDATE: src/i18n/en.json` - `usage/group/tag`, `usage/kind/tag`, `usage/record/tags`, `usage/explorer/noTags`.
- `UPDATE: src/i18n/pt.json` - the same keys in Portuguese.
- `UPDATE: src/i18n/es.json` - the same keys in Spanish.
- `UPDATE: src/resources/usage/words.test.ts` - a case for `kindWord('tag')`.

## Steps

1. Add `'tag'` to `USAGE_GROUPS` after `'project'`.
2. Add `when?: (value: T) => boolean` to `Ticks`, and pass it to each value's command as its `when`.
3. Register the Group ticks with a `when` that shows `tag` only when a shown host has `Offers.tags`.
4. When `by` holds `tag` and a host has no `Offers.tags`, give that host one row "This host has no tags".
5. Send no request to that host.
6. Name the row with no `tag` key "None", as `itemsOf` names a missing key today.
7. Add `tag` to `kindWord`, so the group reads "Tags", and "Users · Tags" with `user`.
8. In `Records.tsx`, add Tags after Pools under Where, one chip per tag, only when the record has tags.
9. Write the words: "By tag", "Tags", "Tags", "This host has no tags", in the three catalogs.

## Validation

- `src/resources/usage/words.test.ts` passes, with `kindWord('tag')`.
- `pnpm typecheck` and `pnpm test` pass.
- By hand on Softov's daemon: "By tag" lists each tag and "None" with the host's totals.
- By hand on Softov's daemon: "By user" and "By tag" together list one row per user and tag.
- By hand with a second host on 0.15.0: it has one "This host has no tags" row.
- The 0.15.0 host's log shows no `by=tag` request.
- Compare the list and the details with states 4 to 6 of `.scratch/mockups/tags.html`, at 1280 and 760, light and dark.

## Resume

Done on 2026-11-29.
`USAGE_TAGGED` is true while a shown host keeps tags, through `trackHosts`, and the Group menu shows "By tag" only then.
`itemsOf` is exported, so a test shows that a host without tags gets its one row and no request.
A row by tag opens no pool.
The chips of a record's Pools and Tags now have a gap between them, as the mockup draws them.
The checks by hand ran on a test daemon with three seeded records, not on Softov's daemon.
No 0.15.0 host was at hand, so the host without tags is checked by `Explorer.test.ts` and `index.test.ts` only.
The suite passes 1185 of 1185.
